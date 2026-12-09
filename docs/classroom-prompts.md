# Teacher-operated Google AI Studio prompts

Use the visual student guide at `examples/guide.html`. The class can design mechanics and play the exported game in an ordinary browser. The eligible teacher operates the authoring service and reviews the code before students receive it.

## Add one shared mechanic

Paste your existing game and the classroom SDK reference into Build mode, then use this prompt. Supply the published URL of the versioned SDK and the public school server origin. The teacher or host enters the class key in the resulting game when opening a room.

> Keep my game playable locally. Put a “Play with classmates” option next to Start. Import Classroom from https://urkrass.github.io/wandering-alchemist/sdk/v1/classroom.js and pass https://wandering-alchemist-classroom-33wa.onrender.com as the endpoint. My game ID is “ink-garden” and my template is “puzzle”. Two players operate the north and south irrigation gates. Each gate has a keyboard-accessible control. Both gates open together to water the garden. In room play, show the gates and watered garden from the latest server snapshot. Use session.toggle("north") and session.toggle("south"). Read snapshot.values.north and snapshot.values.south to decide what to draw. Let one player create a room with a typed class key and the other join using a six-character code. Show the generated aliases, connection status and validation messages. Clear the key after use. Please keep the game a static browser app. Use the existing school service for multiplayer. Do not add Gemini runtime calls, AI keys, student accounts or another backend.

## Adapt the result

> Add one object named “seed”. Each player can try to pick it up. Call session.claim("seed") and draw the owner from snapshot.objects.seed. Give a gentle hint when another player reached it first. Use the seed's owner ID to find their generated alias in snapshot.players. Keep the old behaviour in local practice.

## Verify the generated integration

> Inspect the generated source against the supplied version 1 API. Which lines create a private room, join it, send an action and render its confirmed state? Fix invented method names, duplicate event listeners and actions sent on every animation frame. I will open two independent profiles, operate one gate per profile, reload a participant and ask the host to reset. The UI must show the same garden at each of these steps. Keep the class key, any private connection token, and the teacher admin secret out of the source and logs. Return the exported static files.

## Service eligibility and trial

Google's published terms require users of AI Studio to be 18 or older and restrict use of the service in applications directed to or likely to be accessed by minors. For a school demonstration, the eligible teacher operates the authoring tool. Students contribute designs and test a static, reviewed export whose runtime talks only to the school multiplayer service. No student signs in to the teacher's account or calls a Google model.

The production trial reached the signed-in Build editor and prepared an integration prompt. The account displayed a new terms-acceptance dialog. Generation and execution inside AI Studio were not verified. The separate browser test exercises an authored example against the real school server implementation.

- [Google AI Studio Build guide](https://ai.google.dev/gemini-api/docs/aistudio-build-mode)
- [Gemini API Additional Terms of Service](https://ai.google.dev/gemini-api/terms)
- [Available regions and eligibility](https://ai.google.dev/gemini-api/docs/available-regions)
