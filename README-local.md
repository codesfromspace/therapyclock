# Therapy Clock local launcher

Run locally like Synapse:

- `./TherapyClock.command` starts the local server and opens the app.
- `./Stop TherapyClock.command` stops the local server.
- `TherapyClock.app` can be opened from Finder as a local app launcher.
- `Stop TherapyClock.app` stops it from Finder.

Default URL: `http://127.0.0.1:8123/`

Useful scripts:

- `scripts/therapy-clock-start.zsh`
- `scripts/therapy-clock-stop.zsh`
- `scripts/therapy-clock-status.zsh`

The app is fully local. Timer settings and therapist notes are stored in this browser's `localStorage`.
