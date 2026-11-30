# GridCare AI
Voice-first electricity complaint simulation. No actual dispatch, authentication, telephony or utility integration. Do not enter real personal data. AI name refers to the product concept; classification currently uses multilingual rules, not an LLM.

## Run
`docker compose up --build` then open http://localhost:5000 in Chrome or Edge. No keys or .env required. Alternatively run `python app.py` with Python 3.12 (standard library only). Stop Docker with `docker compose down`.

## Demo
Select language, speak complaint, review transcript and Continue; speak North/South (or translated equivalent), then yes. Open Field staff and update status. Management can toggle team availability. Create two outages in North to see queue ETA increase. Hazard reports show safety advice and a critical flag, not actual emergency dispatch. Unknown complaints go to review/customer desk. ETA is a simple sum of assumed repair duration plus 15 minutes per queued job, not a trained forecast. In-progress jobs retain their assigned team; unavailable teams have no ETA. Demo area names are fictional.

## Dependencies and limitations
Python standard library, SQLite, browser Web Speech API and speech synthesis. Browser recognition may use vendor cloud services, require internet, and vary by language/accent/browser; Gujarati voice output depends on installed voices; if unavailable, the application displays a notice and retains Gujarati text. Hindi and English voice output were observed working on the demo PC; Gujarati output was not. No guarantee of mixed-language recognition; review transcript or type when needed. No API keys. Optional environment variable GRIDCARE_DB sets SQLite path; Compose sets it to /data/gridcare.db. No .env needed. Demo interfaces are not access controlled. Do not expose publicly with real data.

## Test
`python -m unittest discover -v` tests backend rules and queue logic. Browser microphone and Docker must be tested separately. Original-code requirement: this is an AI-assisted scaffold; review hackathon policy, make substantive contributions and disclose assistance if required.


## Gujarati voice fallback
Gujarati prompts use a browser Gujarati voice when available; otherwise the server generates MP3 audio using gTTS. Internet access is required. gTTS uses an unofficial Google Translate service; availability is not guaranteed. Spoken prompt text (including complaint text during confirmation) is sent to that external service. Use only fictional demo complaints, not personal information. If playback fails, read the prompt or press Repeat question. The microphone cancels pending audio. Rebuild using `docker compose up -d --build`; do not remove the database volume.
