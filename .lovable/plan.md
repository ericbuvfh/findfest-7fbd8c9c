# Temporary Event Stories and Home Cleanup

## What will change
- Remove the “Happening Now” carousel from the home feed.
- Remove the category strip above Event Stories so stories sit directly below the header.
- Replace placeholder/news circles with real user stories.
- Let signed-in users add an image story from the “Add story” circle; compress it before upload and show upload progress.
- Open stories in a full-screen viewer and automatically hide them 24 hours after posting.
- Restyle the bottom menu labels with a compact Facebook-like sans-serif font and weight.

## Technical details
- Add a `stories` table containing owner, image URL, creation time, and expiry time, with authenticated insert/delete and public active-story reads.
- Use the existing protected image bucket and each user’s own folder for uploads.
- Subscribe to story changes so newly posted stories appear without refreshing.
- Keep expiry enforced both in the database query and through a database default/check constraint.
- Add generated story types to the client’s database typings.

## Validation
- Check that removed sections no longer render.
- Test story selection, upload, display, viewer close, and signed-out behavior.
- Check the home screen and bottom menu at phone and desktop widths.
