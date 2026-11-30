⚡ GridCare AI

Voice-First Intelligent Complaint Resolution for Power Distribution Utilities

GridCare AI is a multilingual, voice-first electricity complaint management prototype designed to improve consumer accessibility, complaint handling, field staff coordination and management visibility.

Key Features

Voice-based complaint registration in English, Hindi and Gujarati.

Multilingual speech recognition with manual text-entry fallback.

Spoken prompts and complaint confirmation.

Rule-based complaint classification and priority identification.

Automatic complaint ticket generation and team assignment.

Queue-based estimated resolution time (ETA).

Consumer complaint status tracking.

Field staff complaint management and resolution.

Management dashboard and team availability controls.

Safety guidance for hazardous electricity complaints.

Installation and Execution

Prerequisites

Docker Desktop with Docker Compose.

Google Chrome or Microsoft Edge.

Microphone access for voice-based interaction.

Internet connectivity for cloud-dependent speech services and Gujarati audio fallback.

Run the Application

Download or clone this repository, open a terminal in the project folder and execute:

docker compose up --build

Open the application in your browser:

http://localhost:5000

No API keys or .env file are required.

To stop the application:

docker compose down

Do not remove the Docker database volume if you wish to preserve complaint records.

Demonstration Workflow

Consumer

Select English, Hindi or Gujarati.

Speak or type an electricity complaint.

Review the recognized transcript and continue.

Provide the service region: North or South.

Confirm the complaint.

Receive a complaint ID, classification, assigned team and estimated resolution time where available.

Track complaint status.

Field Staff

View assigned complaints.

Update complaint status.

Resolve complaints.

Synchronize updated status with the consumer tracker.

Management

Monitor complaint activity and operational status.

Review team assignments.

Manage team availability.

Gujarati Voice Support

Gujarati prompts use a browser Gujarati voice when available. Otherwise, the application generates MP3 audio through gTTS.

Gujarati voice recognition, spoken prompts and complaint registration were successfully verified on the local demonstration PC.

The gTTS fallback requires internet connectivity and uses an unofficial Google Translate service. Availability is not guaranteed. Prompt text, including complaint text during confirmation, may be transmitted to this external service.

Use fictional demonstration complaints only. If audio playback fails, read the displayed prompt or use the Repeat Question option.

Technology Stack

Python 3.12

SQLite

HTML, CSS and JavaScript

Browser Web Speech API

Browser speech synthesis

gTTS

Docker and Docker Compose

Functional Verification

The following workflows were successfully verified during local prototype testing:

Docker build and application startup.

Hindi and Gujarati speech recognition.

Regional-language complaint confirmation.

Gujarati audio playback.

Complaint registration and classification.

Automatic team assignment.

Field staff status updates and complaint resolution.

Consumer complaint tracker synchronization.

Management dashboard status synchronization.

Testing

Backend rule and queue logic tests are provided in test_app.py.

Run the following command in a Python environment with the required dependencies installed:

python -m unittest discover -v

Browser microphone functionality, audio playback and Docker deployment require separate verification.

Prototype Limitations

GridCare AI is a simulation, not a production electricity utility system.

Complaint classification uses multilingual rules, not a large language model.

ETA is calculated using assumed repair durations and queue delays, not a trained predictive model.

No actual field dispatch, authentication, telephony or live utility integration is implemented.

Browser speech recognition may depend on external cloud services and vary by language, accent and browser.

Mixed-language recognition is not guaranteed.

Demo regions and complaints are fictional.

The demonstration interfaces are not access controlled.

Do not expose the application publicly with real consumer data.

SQLite database storage can be configured using the optional GRIDCARE_DB environment variable. Docker Compose uses /data/gridcare.db.

AI Assistance Disclosure

This prototype was developed with AI-assisted scaffolding and iterative human-led functional testing, workflow validation and refinement. Applicable hackathon rules regarding original contributions and AI assistance should be followed.

Project Vision

To make electricity complaint registration more accessible through regional-language voice interaction while improving complaint coordination, resolution transparency and operational visibility for power distribution utilities.
