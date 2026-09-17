# Simplify event posting and update branding

## Build
- Replace the multi-step posting flow with one compact composer matching the supplied reference: back header, caption field, photo picker/preview, compact event fields, privacy selector, cancel, and publish.
- Keep poster scanning, image fitting/compression, upload progress, validation, and event publishing working in the simpler screen.
- Add a small AI edit button beside the caption that rewrites the caption while preserving the event facts.
- Use the supplied compass-pin mark as the visible app logo, browser icon, and install icons.

## Technical details
- Add a protected caption-editing function using Lovable AI, validated input, CORS, and explicit gateway error messages.
- Preserve one-time terms acceptance and existing event storage/query refresh behavior.
- Verify the posting flow and branding in the live preview on desktop and mobile, then confirm the build log is clean.
