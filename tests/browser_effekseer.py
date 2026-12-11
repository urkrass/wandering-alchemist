"""Compare real sparring frame cadence with the Effekseer layer switched on and off."""

import argparse
import json
import os
from pathlib import Path
from statistics import median

from playwright.sync_api import expect, sync_playwright

from browser_joystick import enter_village, game_url

ROOT = Path(__file__).resolve().parents[1]

PROBE = r"""
(() => {
    let sample = null, cleared = false, gl;
    const now = performance.now.bind(performance);
    const request = window.requestAnimationFrame.bind(window);
    const nativeGetContext = HTMLCanvasElement.prototype.getContext;
    const canvasPrototype = HTMLCanvasElement.prototype;

    function stats() {
        return {...window.alchemistParticleStats};
    }
    canvasPrototype.getContext = function (kind, options) {
        const context = nativeGetContext.apply(this, arguments);
        if (context && kind === 'webgl2' && this.id === 'village' && !gl) {
            gl = context;
            const clear = gl.clear.bind(gl);
            gl.clear = mask => {
                cleared = true;
                clear(mask);
            };
        }
        return context;
    };
    window.requestAnimationFrame = callback => request(timestamp => {
        if (!sample) {
            callback(timestamp);
            return;
        }
        cleared = false;
        const start = now();
        callback(timestamp);
        const end = now();
        if (!cleared) return;
        sample.frames.push([timestamp, end - start, Number(window.alchemistParticleStats?.active || 0)]);
    });
    window.particleProbe = {
        begin() {
            sample = {frames: [], before: stats()};
        },
        end() {
            const {frames, before} = sample;
            sample = null;
            const ext = gl?.getExtension('WEBGL_debug_renderer_info');
            return {
                frames, before, after: stats(),
                renderer: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
                drawingBuffer: [gl?.drawingBufferWidth, gl?.drawingBufferHeight],
                particleResources: performance.getEntriesByType('resource')
                    .filter(item => {
                        const url = new URL(item.name);
                        return !url.searchParams.has('url') &&
                            /effekseer[.-]min|\.efk(?:efc)?$|\.wasm$/i.test(url.pathname);
                    })
                    .map(item => ({name: new URL(item.name).pathname, encodedBytes: item.encodedBodySize}))
            };
        }
    };
})()
"""

AUTOPLAY = r"""
ms => new Promise(resolve => {
    const panel = document.querySelector('.sparring-controls');
    const strike = panel.querySelector('[data-spar=strike]');
    const heal = panel.querySelector('[data-spar=salve]');
    const prize = panel.querySelector('.sparring-prize');
    const caption = panel.querySelector('.sparring-caption');
    const combo = panel.querySelector('.sparring-combo');
    const started = performance.now();
    let attempted = 0, biggestChain = 0, reachedRange = false, won = false, seenThreat = false;
    let lastStrike = -Infinity;
    const timer = setInterval(() => {
        const now = performance.now();
        biggestChain = Math.max(biggestChain, Number(combo.dataset.hits) || 0);
        if (panel.hasAttribute('data-danger')) {
            seenThreat = true;
            reachedRange = true;
        }
        if (caption.textContent === 'Next bout in a moment') reachedRange = false;
        if (!heal.hidden && !heal.disabled) heal.click();
        if (!strike.hidden && !strike.disabled && reachedRange && now - lastStrike > 175) {
            strike.click();
            attempted++;
            lastStrike = now;
        }
        if (!prize.hidden) won = true;
        if (now - started >= ms) {
            clearInterval(timer);
            resolve({attempted, biggestChain, won, seenThreat});
        }
    }, 35);
})
"""


def p95(values):
    return sorted(values)[round((len(values) - 1) * .95)]


def summarize(sample):
    rows = sample.pop('frames')
    intervals = [b[0] - a[0] for a, b in zip(rows, rows[1:])]
    callbacks = [row[1] for row in rows]
    charged = [row[1] for row in rows if row[2]]
    assert len(rows) >= 10, len(rows)
    info = {
        'frames': len(rows),
        'fps': round(1000 * len(intervals) / sum(intervals), 2),
        'medianFrameMs': round(median(intervals), 2),
        'p95FrameMs': round(p95(intervals), 2),
        'medianCallbackMs': round(median(callbacks), 2),
        'p95CallbackMs': round(p95(callbacks), 2),
        'effectFrames': len(charged),
        'medianEffectFrameCallbackMs': round(median(charged), 2) if charged else None,
        **sample,
    }
    return info


def run(browser, url, mode, weapon, args):
    reward = mode == 'reward'
    fallback = mode == 'fallback'
    reduced = mode == 'reduced'
    viewport = {'width': args.width, 'height': args.height}
    with browser.new_context(viewport=viewport, device_scale_factor=1,
                             reduced_motion='reduce' if reduced else 'no-preference') as context:
        page = context.new_page()
        errors, refused_runtime = [], []
        page.on('pageerror', lambda error: errors.append(str(error)))
        query = '' if mode == 'baseline' else '?effects=off' if mode == 'off' else '?effects=debug'
        page.add_init_script(PROBE)
        if fallback:
            def refuse_runtime(route):
                refused_runtime.append(route.request.url)
                route.abort()

            page.route('**/*.wasm', refuse_runtime)
        page.add_init_script(f"""
            (() => {{
                const chapter = {{version:1,started:true,tide:'closed',items:[],seals:[],inscriptions:[],
                    cedar:false,observed:[],blend:[],bottled:false,complete:false,wheel:null,air:null}};
                const pack = {{weapons:['staff','blade','maul'],weapon:{json.dumps(weapon)},salves:1,reward:{str(reward).lower()}}};
                localStorage.setItem('first-ferry:solo:v1', JSON.stringify({{chapter, pack,
                    player:{{x:-5.25,z:{16.25 if reward else 12.85},facing:0}}
                }}));
            }})()
        """)
        page.goto(url + query)
        enter_village(page)
        if mode in ('debug', 'reward'):
            page.wait_for_function('window.alchemistParticleStats?.ready', timeout=20_000)
        elif fallback:
            assert not page.evaluate('window.alchemistParticleStats?.ready')
        if reward:
            prize = page.get_by_role('button', name='Open prize chest').first
            expect(prize).to_be_visible()
            page.evaluate('particleProbe.begin()')
            prize.click()
            page.wait_for_function('window.alchemistParticleStats?.reward > 0')
            page.wait_for_timeout(1300)
            page.wait_for_function('window.alchemistParticleStats?.active === 0')
            result = summarize(page.evaluate('particleProbe.end()'))
            assert result['after']['reward'] - result['before']['reward'] == 1, result
            assert result['after']['draws'] > result['before']['draws'], result
            assert result['after']['active'] == 0, result
            assert not errors, errors
            return {'variant': mode, **result}
        bell = page.get_by_role('button', name='Ring the sparring bell')
        expect(bell).to_be_visible()
        page.wait_for_timeout(3750)
        page.evaluate('particleProbe.begin()')
        page.wait_for_timeout(3000)
        idle = summarize(page.evaluate('particleProbe.end()'))
        bell.click()
        page.evaluate('particleProbe.begin()')
        play = page.evaluate(AUTOPLAY, args.duration * 1000)
        combat = summarize(page.evaluate('particleProbe.end()'))
        assert not errors, errors
        assert play['seenThreat'] and play['attempted'] > 0 and play['biggestChain'] > 0, play
        if mode == 'debug':
            assert combat['after']['weapon'] > combat['before']['weapon'], combat
            assert combat['after']['draws'] > combat['before']['draws'], combat
        if mode in ('baseline', 'off', 'reduced'):
            assert not combat['particleResources'], combat
        if fallback:
            assert refused_runtime, 'The runtime failure was not exercised'
        if fallback or reduced:
            assert not combat['after'].get('draws'), combat
        return {'variant': mode, 'weapon': weapon, 'idle': idle, 'combat': combat, 'gameplay': play}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dist', type=Path, default=ROOT / 'dist')
    parser.add_argument('--url')
    parser.add_argument('--mode', choices=['paired', 'baseline', 'reward', 'fallback', 'reduced'],
                        default='paired', help='Use baseline with a build made before Effekseer was added.')
    parser.add_argument('--weapons', nargs='+', choices=['staff', 'blade', 'maul'], default=['staff', 'blade', 'maul'])
    parser.add_argument('--duration', type=float, default=6)
    parser.add_argument('--width', type=int, default=960)
    parser.add_argument('--height', type=int, default=635)
    args = parser.parse_args()
    flags = ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader',
             '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']
    with game_url(args.url, args.dist) as url, sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), args=flags)
        try:
            weapons = args.weapons[:1] if args.mode == 'reward' else args.weapons
            for index, weapon in enumerate(weapons):
                if args.mode == 'paired':
                    variants = ['off', 'debug'] if index % 2 == 0 else ['debug', 'off']
                else:
                    variants = [args.mode]
                for variant in variants:
                    result = run(browser, url, variant, weapon, args)
                    print(json.dumps({'browser': browser.version, **result}), flush=True)
        finally:
            browser.close()


if __name__ == '__main__':
    main()
