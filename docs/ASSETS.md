# Visual assets

The original V-and-wave mark is stored as mobile/assets/logo.svg and rendered into icon.png, splash-icon.png and favicon.png by scripts/prepare-assets.mjs.

Vedha’s fictional portrait was generated with the built-in image_gen tool, then saved to mobile/assets/vedha-source.png. The optimized application asset is mobile/assets/vedha.jpg. The built-in tool was used, not a CLI/API fallback.

## Final portrait prompt

Use case: photorealistic-natural. Asset type: portrait photograph for Super Vedha, a premium personal English tutor Android app. Primary request: an original natural portrait of Vedha, a friendly Indian female English teacher in her early thirties, wearing a simple cream professional casual blouse, dark softly wavy shoulder-length hair, subtle small gold earrings, warm confident welcoming smile, looking at camera. Scene/backdrop: softly lit warm ivory studio with very subtle lavender undertone. Composition: vertical portrait, head and upper torso, comfortably framed with space around the head, hands out of frame. Lighting: natural soft daylight, editorial photography, realistic skin texture. Constraints: one fictional adult woman, premium understated styling, no text, no logos, no watermark, no robotic features, no cartoon, no artificial plastic skin.

## Bundled scenario photographs

The application bundles optimized JPEGs so scenario imagery remains available offline:

- office.jpg: [Unsplash source](https://images.unsplash.com/photo-1497366754035-f200968a6e72)
- restaurant.jpg: [Unsplash source](https://images.unsplash.com/photo-1517248135467-4c7edcad34c4)
- airport.jpg: [Unsplash source](https://images.unsplash.com/photo-1436491865332-7a61a109cc05)
- city.jpg: [Unsplash source](https://images.unsplash.com/photo-1449824913935-59a10b8d2000)

Fonts are provided through the @expo-google-fonts packages for Plus Jakarta Sans, Inter and Noto Sans Telugu. Their package licenses remain in the dependency distribution. Lucide supplies the line icons.
