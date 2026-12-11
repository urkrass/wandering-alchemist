# Wicker Yard particles

Open the `.efkefc` files in [Effekseer 1.80.8](https://github.com/effekseer/Effekseer/releases/tag/1808) to edit their embedded projects. Keep both 32 × 32 textures next to the effects. The staff scatters straw-coloured splinters, the blade sheds copper glints, the maul throws clay chips and dust, and claiming the prize chest releases a brief rise of honey-coloured motes.

The game loads the runtime when the player approaches the Wicker Yard. Effekseer shares the village canvas and depth buffer with Three.js and draws only while an effect is active. The game limits concurrent bursts to eight, or five under software WebGL. Reduced-motion mode, Canvas 2D and a failed runtime load use the existing sparring feedback. Use `?effects=off` to compare against that fallback or `?effects=debug` to inspect particle counters.

After `npm run build`, run `python tests/browser_effekseer.py` for paired Chromium timings. The harness uses SwiftShader so the comparison can also run without a hardware GPU. Use `--mode reward`, `--mode fallback` and `--mode reduced` for the prize and compatibility checks.

The vendored [EffekseerForWebGL 1.80.8 archive](https://github.com/effekseer/Effekseer/releases/download/1808/EffekseerForWebGL1.80.8.zip) has SHA-256 `cf52e634f7db0c46d925561341170b0c44cfb33b3299c852ee72018e18fce57e`. The WASM is byte-identical to the release. The JavaScript wrapper accepts inlined PNG URLs for the offline build, reports failed WASM loads and unregisters the WebGL context on disposal. See the [Effekseer MIT notice](../../../docs/licenses/Effekseer-MIT.txt).
