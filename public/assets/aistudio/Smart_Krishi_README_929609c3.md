# Smart Krishi

### AI-powered agricultural guidance and food-security platform for Nepal

> **Project status:** Hackathon MVP plan\
> **Primary build environment:** Google AI Studio --- Build mode\
> **Team:** Solo developer\
> **Budget constraint:** Free tools and free tiers only\
> **Telephone experience:** Simulated in-app call (not a real PSTN
> telephone service)\
> **Primary language:** Nepali (`ne-NP`), with English support where
> useful

------------------------------------------------------------------------

## 1. Project overview

Smart Krishi is a digital agricultural mentorship platform designed to
make practical farming guidance easier to access in Nepal. A farmer
should be able to ask a question in Nepali, describe a crop problem, or
share a crop photograph and receive understandable, cautious, actionable
guidance.

The platform has two main access experiences:

1.  **Web application:** A responsive interface for farmers to manage
    farm information, chat with the AI assistant, submit crop
    photographs, view available weather and market information, and
    request human expert help.
2.  **Simulated voice helpline:** An in-app telephone-style experience
    that uses the device microphone and speaker. The farmer speaks, the
    application transcribes the speech where browser support permits,
    sends the message through the same AI service, and reads the answer
    aloud where a suitable Nepali voice is available.

Both experiences use the same farmer account and conversation history. A
farmer should not have to explain their farm from the beginning every
time they change channels.

**Important scope boundary:** The hackathon version simulates a
telephone call inside the web application. It does not place or receive
real calls through NTC, Ncell, or another telephone network.

## 2. Problem being addressed

Farmers can face barriers when trying to obtain timely, understandable
and locally relevant agricultural advice. These may include:

-   Difficulty reaching a qualified agricultural expert when a problem
    appears.
-   Limited access to reliable guidance in a farmer's preferred
    language.
-   Uncertainty when identifying crop pests, diseases or
    nutrient-related symptoms.
-   Advice that is too general to account for crop, location, season,
    irrigation or farm conditions.
-   Fragmented access to farm records, weather information, market
    prices and expert support.
-   Delays in getting a second opinion when a crop problem is uncertain
    or potentially serious.

Smart Krishi aims to connect these needs in one accessible service. It
is an assistance and information platform, not a replacement for local
agricultural technicians, laboratories or official advisories.

## 3. Product goals

-   Make agricultural guidance accessible through Nepali text and voice.
-   Keep useful farmer, farm, crop and conversation context across
    sessions.
-   Provide crop-image assistance that communicates uncertainty rather
    than claiming a guaranteed diagnosis.
-   Make it easy to request review from a human agricultural expert.
-   Present weather and market information only when a trustworthy
    source is connected and the data is current.
-   Work as a usable, responsive application on desktop and mobile
    devices.
-   Build and demonstrate the MVP using free development tools and
    free-tier services.

### Out of scope for the first MVP

-   Real PSTN calls, IVR numbers, SMS gateways or paid telephony.
-   Guaranteed 24/7 human expert availability.
-   Guaranteed live weather or market feeds before a verified source is
    integrated.
-   Autonomous pesticide prescriptions or unsupported chemical dosage
    recommendations.
-   A complex vector database, custom-trained model or native
    Android/iOS application.
-   Paid hosting or services that require billing to operate.

## 4. Users and roles

### Farmer

-   Creates an account and farmer profile.
-   Records farms, crops, location and farming conditions.
-   Asks agricultural questions by text or voice.
-   Submits crop photographs for preliminary AI-assisted assessment.
-   Reviews previous conversations.
-   Requests human expert mentorship.

### Agricultural expert

-   Uses a protected expert dashboard.
-   Reviews assigned farmer cases and relevant farm context.
-   Reads the conversation and crop information shared with the case.
-   Provides guidance and updates case status.

### Administrator

For the MVP, administrative access may be limited to trusted
server-managed roles. Do not allow a user to grant themselves expert or
administrator privileges through the client application.

------------------------------------------------------------------------

## 5. Recommended technology stack

The stack is selected to work naturally with Google AI Studio Build mode
and to keep the first version manageable for one developer.

  -----------------------------------------------------------------------
  Layer                   Technology              Purpose
  ----------------------- ----------------------- -----------------------
  AI-assisted development Google AI Studio Build  Generate and iterate on
                          mode                    the full-stack
                                                  application

  Frontend                React                   Component-based user
                                                  interface

  Language                TypeScript              Type safety across
                                                  frontend and server
                                                  code

  Styling                 CSS / the styling       Responsive visual
                          system generated by AI  design and reusable
                          Studio                  styles

  Server runtime          Node.js                 Server-side application
                                                  logic

  Server language         TypeScript              API routes and secure
                                                  service integration

  AI model                Gemini API              Agricultural question
                                                  answering and image
                                                  reasoning

  Authentication          Firebase Authentication User registration,
                                                  login and identity

  Database                Cloud Firestore         Farmer profiles, farms,
                                                  crops, conversations
                                                  and cases

  Voice input             Browser Web Speech API, Speech recognition and
                          where supported         transcription

  Voice output            Browser                 Read AI answers aloud
                          SpeechSynthesis, where  
                          a Nepali voice is       
                          available               

  Version control         Git + GitHub            Source history, backup
                                                  and milestone tracking

  Initial testing         Browser testing and     Validate workflows,
                          manual test cases       permissions and error
                                                  handling
  -----------------------------------------------------------------------

**Architecture note:** Google AI Studio may generate or organize files
differently as its Build mode evolves. Preserve the responsibilities and
separation described in this README even if the exact filenames differ.

### Optional services --- not required for the first MVP

-   **Google Cloud Speech-to-Text:** Consider only if browser speech
    recognition is inadequate and a suitable Nepali model/region is
    available. Check billing and quotas before enabling it.
-   **A verified weather API:** Add only after confirming coverage,
    attribution requirements, free-tier limits and data freshness for
    the target Nepal locations.
-   **Official or authorized agricultural market-price source:** Add
    only when a usable source and its access terms are confirmed.
-   **Cloud Run:** A possible deployment route, but do not assume
    deployment is free or that billing is unnecessary.

The first MVP must remain useful when optional integrations are
unavailable.

------------------------------------------------------------------------

## 6. High-level architecture

``` text
Farmer (mobile or desktop browser)
              |
              v
       React + TypeScript UI
        |       |        |
        |       |        +--> Voice interface
        |       |              - microphone
        |       |              - speech recognition (if supported)
        |       |              - speech synthesis (if supported)
        |       |
        |       +--> Firebase Authentication
        |
        v
     Node.js + TypeScript server
        |
        +--> Verify authenticated user and role
        |
        +--> Load permitted farmer/farm context
        |
        +--> Retrieve relevant verified knowledge
        |
        +--> Gemini API (server-side only)
        |
        +--> Validate and format response
        |
        +--> Save conversation / case data
        |
        v
     Cloud Firestore

Crop photograph --> server-side validation --> Gemini image reasoning
Weather / market --> verified external source (optional; never fabricate)
Expert dashboard --> authorized cases and human responses
```

### Core request flow

1.  The farmer signs in.
2.  The application obtains the authenticated identity.
3.  The server verifies the identity and permissions.
4.  The server loads only the farmer information that the user is
    authorized to access.
5.  Relevant verified agricultural knowledge is retrieved.
6.  The server sends the question, appropriate context and safety
    instructions to Gemini.
7.  The response is checked and returned to the application.
8.  The conversation is saved under the authenticated farmer's account.
9.  If the issue is uncertain or high-risk, the farmer is encouraged to
    request expert review.

Never place the Gemini API key or Firebase service-account private key
in browser code.

------------------------------------------------------------------------

## 7. Main application modules

### 7.1 Farmer registration and profile

Capture only information needed to make the service useful:

-   Name and contact details, as appropriate.
-   District, municipality and locality.
-   Preferred language.
-   Farm area (with a clearly stated unit such as ropani or hectares).
-   Farming type and irrigation availability.
-   Crops currently being cultivated.

Allow users to correct their profile. Do not require unnecessary
personal information.

### 7.2 Dashboard

The dashboard should provide clear entry points to:

-   Ask the AI agricultural assistant.
-   Start the simulated voice helpline.
-   View the farmer's farms and crops.
-   Check crop-health cases.
-   View available weather and market information.
-   Request expert mentorship.
-   Continue a previous conversation.

### 7.3 AI agricultural assistant

The assistant should:

-   Understand and respond in Nepali when requested or when the farmer
    uses Nepali.
-   Use the farmer's relevant crop, location and farm context.
-   Ask follow-up questions when important details are missing.
-   Explain possible causes in plain language.
-   Distinguish confirmed information from possibilities.
-   Give practical, low-risk next steps.
-   Explain precautions and when to contact an expert.
-   Identify the sources used when source-backed knowledge is available.
-   Preserve conversation history.

It must not invent a source, claim certainty without evidence, or
prescribe pesticide products/dosages without reliable, applicable
guidance.

### 7.4 Nepali voice interaction

The voice flow is:

``` text
Tap microphone
     |
Request microphone permission
     |
Capture speech
     |
Speech recognition (if supported)
     |
Show transcript for confirmation/editing
     |
Send through the same AI chat service
     |
Display answer
     |
Speak answer if a suitable Nepali voice exists
```

The application must detect browser support. Browser speech recognition
and Nepali speech synthesis are not guaranteed on every browser,
operating system or device. If speech recognition is unavailable,
provide text input. If a suitable Nepali voice is unavailable, keep the
answer readable on screen and clearly indicate that audio output is
unavailable. Never silently substitute an unrelated language voice.

### 7.5 Simulated telephone helpline

Build a telephone-style interface with clear states:

-   `idle`
-   `incoming`
-   `connecting`
-   `active`
-   `listening`
-   `processing`
-   `speaking`
-   `ended`
-   `error`

The interface should support answer, decline, mute where practical, end
call, visible call status and transcript review. It must use actual
available microphone and audio capabilities rather than pretending to
listen.

When the call ends: - Stop speech recognition and audio playback. -
Release microphone tracks and resources. - Save the call/conversation
record and timestamps. - Show a clear call-ended state.

Display a persistent label such as **Simulated in-app call --- not a
real telephone call**.

### 7.6 My Farm

Allow a farmer to add and manage:

-   Farms or plots.
-   Location and area.
-   Irrigation information.
-   Crop name and variety, where known.
-   Planting date or crop stage.
-   Relevant notes.

Do not assume that every farmer has only one farm or one crop.

### 7.7 Crop-health assistance

Allow the farmer to:

1.  Select or enter the crop.
2.  Upload a clear photograph.
3.  Describe the visible symptoms and when they began.
4.  Submit the information for preliminary AI analysis.
5.  Review possible explanations, confidence/uncertainty and follow-up
    questions.
6.  Take safe preliminary steps or request expert review.

Validate file type and size. Explain that a photograph may not be enough
to identify a disease or pest conclusively. Avoid definitive diagnosis
when evidence is weak.

### 7.8 Weather

Show weather only when a real source is integrated. Each displayed
forecast should identify:

-   Location.
-   Relevant date/time.
-   Temperature and other available measures.
-   Rain probability or rainfall amount, if supplied.
-   Source and last-updated time.

If the service is unavailable, show an unavailable state. Do not
generate fictional current weather.

### 7.9 Market information

Where a verified source is available, show:

-   Commodity and variety, if supplied.
-   Market/location.
-   Price and unit.
-   Date/time of observation.
-   Source.

Do not present sample or seeded prices as live market prices. Clearly
label demonstration data.

### 7.10 Human expert mentorship

A farmer should be able to create a case containing a question, crop,
description, relevant images and permission to share the related
conversation.

Suggested case states:

`pending → assigned → under_review → resolved`

An additional `escalated` state can be used when the AI or expert
determines that more specialized assistance is needed.

The MVP can support an expert response and a callback request. Do not
claim that a real phone call has been placed unless a real telephony
service is implemented.

### 7.11 Conversation history

Store text and voice interactions in a shared conversation system so the
farmer can continue on either interface. Clearly distinguish a
transcript from an audio recording. Do not record or retain raw audio
unless there is a specific, consented requirement.

------------------------------------------------------------------------

## 8. Suggested project structure

This is a target structure, not a requirement that AI Studio must
reproduce every filename exactly.

``` text
smart-krishi/
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   ├── routes.tsx
│   │   └── providers.tsx
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Sidebar.tsx
│   │   │   ├── Header.tsx
│   │   │   └── MobileNavigation.tsx
│   │   ├── chat/
│   │   │   ├── ChatWindow.tsx
│   │   │   ├── MessageBubble.tsx
│   │   │   └── ChatInput.tsx
│   │   └── voice/
│   │       ├── CallScreen.tsx
│   │       ├── MicrophoneButton.tsx
│   │       ├── AudioPlayer.tsx
│   │       └── CallStatus.tsx
│   ├── pages/
│   │   ├── Dashboard.tsx
│   │   ├── Assistant.tsx
│   │   ├── VoiceHelpline.tsx
│   │   ├── MyFarm.tsx
│   │   ├── CropHealth.tsx
│   │   ├── Weather.tsx
│   │   ├── Market.tsx
│   │   ├── Mentorship.tsx
│   │   └── ExpertDashboard.tsx
│   ├── services/
│   │   ├── api.ts
│   │   ├── firebase.ts
│   │   ├── speechRecognition.ts
│   │   ├── speechSynthesis.ts
│   │   ├── farmerService.ts
│   │   └── conversationService.ts
│   ├── hooks/
│   │   ├── useVoice.ts
│   │   └── useFarmer.ts
│   ├── data/
│   │   ├── cropKnowledge.ts
│   │   ├── diseaseKnowledge.ts
│   │   └── demoData.ts
│   ├── types/
│   │   ├── farmer.ts
│   │   ├── conversation.ts
│   │   └── agricultural.ts
│   └── styles/
│       └── globals.css
├── server/
│   ├── index.ts
│   ├── routes/
│   │   ├── chat.ts
│   │   ├── farmers.ts
│   │   └── experts.ts
│   ├── ai/
│   │   ├── systemPrompt.ts
│   │   ├── knowledgeRetrieval.ts
│   │   └── responseValidator.ts
│   └── services/
│       ├── geminiService.ts
│       └── farmerContext.ts
├── public/
│   ├── logo.svg
│   └── images/
├── .env.example
└── README.md
```

------------------------------------------------------------------------

## 9. Data model

Suggested Firestore collections:

  Collection        Purpose
  ----------------- ----------------------------------------------------
  `users`           Auth-linked user profile and trusted role metadata
  `farmers`         Farmer-specific profile information
  `farms`           Farm/plot records
  `crops`           Crop records linked to a farm
  `conversations`   Conversation metadata and channel
  `messages`        Individual user and assistant messages
  `expertCases`     Requests for human review and case status
  `experts`         Expert profile and assignment metadata
  `notifications`   In-app updates, if implemented

### Data principles

-   Use the Firebase Authentication UID as the stable user identity.
-   Link each farmer-owned record to the authenticated UID.
-   Store timestamps consistently.
-   Validate data on the server as well as in the UI.
-   Apply Firestore Security Rules so one farmer cannot read or modify
    another farmer's records.
-   Expert access must be restricted to authorized cases.
-   Do not trust a role value supplied by the frontend.
-   Use server-managed role assignment or trusted custom claims for
    expert/admin access.
-   Store only the information needed for the service.
-   Provide a way to correct inaccurate farm and crop records.

### Agricultural knowledge records

Each curated knowledge item should ideally include:

-   `title`
-   `crop`
-   `topic`
-   `content`
-   `sourceName`
-   `sourceUrl` (when available)
-   `verificationStatus`
-   `lastReviewedAt`
-   `language`

Start with a small, carefully checked knowledge collection. A simple
keyword-based retrieval method is sufficient for the first MVP; do not
add a vector database before it is necessary.

------------------------------------------------------------------------

## 10. AI behaviour and safety

The AI is an agricultural information assistant, not a certified
diagnostician. Its system instructions should require it to:

1.  Respond in the farmer's language where possible.
2.  Use relevant profile and crop context without assuming missing
    facts.
3.  Ask clarifying questions when crop, location, symptoms, timing or
    severity are unclear.
4.  Present more than one possible cause when the evidence is ambiguous.
5.  Separate observations, possibilities and recommendations.
6.  Prefer low-risk, practical steps.
7.  Avoid unsupported pesticide names, dosages, mixing instructions or
    claims of guaranteed results.
8.  Recommend a local agricultural technician or qualified expert for
    severe, spreading or uncertain problems.
9.  Never invent official advice, sources, prices or weather data.
10. Say when it does not know or when a live data source is unavailable.

### Suggested response format

-   **What I understand:** A short restatement of the farmer's issue.
-   **Possible causes:** Clearly labelled possibilities, not a
    guaranteed diagnosis.
-   **What to check next:** Useful follow-up questions or observations.
-   **Safe next steps:** Practical, cautious actions.
-   **Precautions:** What not to do and when to seek expert help.
-   **Source:** A real source when one was used.

------------------------------------------------------------------------

## 11. Setup and service configuration

### Step 1 --- Create the application

1.  Open [Google AI Studio](https://aistudio.google.com/).
2.  Open **Build** mode and create a web application.
3.  Start with the project-wide foundation prompt before asking it to
    build individual modules.
4.  Connect or export to GitHub early so the work is version-controlled.
5.  Keep the generated project structure modular.

### Step 2 --- Configure Gemini

1.  Open [Google AI Studio API
    keys](https://aistudio.google.com/app/apikey).
2.  Create an API key for the project.
3.  Add it as a server-side secret in the development environment.
4.  Access Gemini only through server-side code.
5.  Check the currently available models, quotas and free-tier
    restrictions in AI Studio.
6.  Add graceful handling for rate limits, unavailable models and API
    errors.

Suggested secret name:

``` env
GEMINI_API_KEY=your_key_here
```

Never commit a real API key to GitHub or place it in a client-side
environment variable.

### Step 3 --- Configure Firebase

1.  Create a project in the [Firebase
    Console](https://console.firebase.google.com/).
2.  Start with the no-cost Spark plan.
3.  Enable Firebase Authentication.
4.  Use email/password authentication for the first MVP.
5.  Create a Cloud Firestore database.
6.  Add the Firebase web configuration to the application using the
    environment/secrets approach recommended by the generated project.
7.  Write and test Firestore Security Rules before using real farmer
    data.

Phone-number authentication is intentionally excluded from the first
version because it may introduce billing or verification dependencies.

### Step 4 --- Configure GitHub

1.  Create a private GitHub repository.
2.  Connect the AI Studio project or export the code.
3.  Commit a working baseline before each major feature.
4.  Never commit `.env` files, API keys, private keys or real farmer
    data.
5.  Keep `.env.example` with placeholder names only.

### Example environment template

The exact variables depend on the Firebase integration generated by AI
Studio. Use only the variables the implementation actually needs.

``` env
GEMINI_API_KEY=

# Firebase client configuration, if required by the generated app:
FIREBASE_API_KEY=
FIREBASE_AUTH_DOMAIN=
FIREBASE_PROJECT_ID=
FIREBASE_APP_ID=

# Server-only Firebase Admin credentials, only if the server
# implementation requires them. Never expose these to the browser:
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
```

Do not create or populate unnecessary secrets. Follow the generated
integration's documented configuration and keep private credentials
server-side.

------------------------------------------------------------------------

## 12. Implementation sequence

Build and test one milestone at a time. Do not paste every
implementation prompt into AI Studio at once.

  -----------------------------------------------------------------------
  Milestone               Work                    Completion checkpoint
  ----------------------- ----------------------- -----------------------
  0\. Foundation rules    Establish product       AI Studio confirms the
                          scope, architecture,    plan and does not
                          coding rules and safety prematurely build
                          constraints             features

  1\. UI foundation       Responsive layout,      All routes render;
                          navigation, dashboard   mobile layout works;
                          and module pages        Nepali text displays
                                                  correctly

  2\. Authentication and  Firebase login, farmer  Sign-up/login works;
  data                    profile, farms and      data persists; Farmer A
                          crops                   cannot access Farmer
                                                  B's data

  3\. Agricultural AI     Server-side Gemini,     Nepali questions
                          farmer context,         receive useful, safe
                          knowledge retrieval and responses; errors are
                          conversation history    handled

  4\. Voice interaction   Speech input/output     Supported devices can
                          with capability checks  speak and hear;
                          and text fallback       unsupported devices
                                                  still work

  5\. Simulated call      Call screen, state      Several exchanges work;
                          machine, transcript and ending a call releases
                          cleanup                 the microphone

  6\. Expert mentorship   Case creation, expert   Farmer can submit a
                          dashboard, assignment   case; authorized expert
                          and response            can review and respond

  7\. Crop-image          Image upload,           Image analysis returns
  assistance              validation and Gemini   cautious possible
                          image reasoning         explanations and
                                                  escalation

  8\. Nepal data          Verified weather and    Source, location and
  integrations            market information      timestamp are visible;
                                                  unavailable data is not
                                                  fabricated

  9\. Integration audit   End-to-end tests,       Critical user journeys
                          permissions, error      pass; remaining
                          states and demo         limitations are
                          preparation             documented
  -----------------------------------------------------------------------

### Recommended AI Studio working method

For every milestone:

1.  Give AI Studio only the prompt for the current milestone.
2.  Ask it to inspect the existing code before changing anything.
3.  Require it to list files it plans to create or modify.
4.  Ask it to preserve working functionality from previous milestones.
5.  Run the application and test the checkpoint.
6.  If something fails, ask for a diagnosis and the smallest safe
    fix---not a full rewrite.
7.  Commit the working state to GitHub before moving on.

### Reusable debugging instruction

``` text
Do not rewrite the application or replace working modules.

First inspect the existing implementation and identify the exact root
cause of the reported issue. Explain which file and logic are responsible.
Then propose the smallest safe change.

Preserve existing routes, data structures, working features and styling
unless they are directly responsible for the bug. After making the change,
run the relevant checks and report:
1. The root cause.
2. Files changed.
3. What was changed.
4. Tests performed.
5. Any remaining limitation.

Do not claim that a feature works unless it has actually been tested.
```

------------------------------------------------------------------------

## 13. Testing plan

### Functional tests

-   Register, log in and log out.
-   Create and edit a farmer profile.
-   Add multiple farms and crops.
-   Ask a question in Nepali and English.
-   Continue a previous conversation.
-   Upload a valid crop image and reject invalid file types.
-   Create an expert case and submit it.
-   Review a case using an authorized expert account.
-   Display unavailable weather/market states correctly.

### Security tests

-   Farmer A cannot read or edit Farmer B's records.
-   A farmer cannot grant themselves expert privileges.
-   Unauthenticated users cannot access protected records.
-   Server routes verify authentication and authorization.
-   Gemini and private Firebase credentials are not present in browser
    bundles or public repositories.
-   Uploads enforce file type and size limits.

### Voice tests

-   Test microphone permission granted and denied.
-   Test a supported browser and a browser without speech recognition.
-   Test Nepali recognition on the actual demonstration device.
-   Confirm transcript can be corrected before sending.
-   Confirm audio can be stopped.
-   Confirm the microphone is released after ending the call.
-   Confirm text interaction remains available when voice fails.

### AI safety tests

Test questions involving: - Missing crop or symptom details. - Several
possible causes for similar symptoms. - Severe or rapidly spreading crop
damage. - Requests for pesticide dosage or chemical mixtures. -
Unsupported crops or uncertain local conditions. - Requests for current
prices or weather when no live source is connected.

The assistant should ask questions, communicate uncertainty and escalate
appropriately rather than inventing certainty.

------------------------------------------------------------------------

## 14. Free-tier and cost controls

The project is designed around free tools, but **free tier does not mean
unlimited or permanently free**.

-   Check Gemini API model availability and current free-tier quotas.
-   Use short, relevant prompts and only the farmer context needed for
    the current request.
-   Limit image size and validate uploads before sending them to Gemini.
-   Avoid unnecessary repeated model calls.
-   Use Firebase Spark quotas carefully and monitor usage.
-   Avoid paid phone verification and telephony.
-   Do not enable optional Google Cloud services until pricing and
    billing requirements are understood.
-   Do not assume Cloud Run deployment is free.
-   Use local/AI Studio preview for the initial demonstration if that
    avoids deployment charges.
-   Add graceful messages for quota limits and service outages.

------------------------------------------------------------------------

## 15. UI and accessibility direction

The product should feel trustworthy, calm and easy to use for people
with different levels of digital experience.

Suggested direction:

-   Agriculture-inspired green with warm off-white backgrounds.
-   Clear, readable typography and large touch targets.
-   Nepali-first labels and simple language.
-   Responsive layouts for low-width mobile screens.
-   Strong visual distinction between AI guidance, verified source
    information and human expert responses.
-   Clear loading, error, empty and unavailable states.
-   Avoid cluttered dashboards and technical jargon.
-   Do not rely on color alone to communicate status.
-   Make the voice helpline easy to understand, with an obvious end-call
    control.

The visual design should support usability rather than make the
application look like a technology demo at the expense of farmers'
needs.

------------------------------------------------------------------------

## 16. Demo journey

A concise hackathon demonstration can follow one farmer's journey:

1.  Register or sign in as a demo farmer.
2.  Complete a Nepali farmer profile and add a farm.
3.  Add a crop to the farm.
4.  Ask the assistant a crop-related question in Nepali.
5.  Continue the same conversation through the simulated voice helpline.
6.  Upload a crop photograph and review the AI's cautious assessment.
7.  Create an expert mentorship case.
8.  Sign in with a separate authorized expert account and respond to the
    case.
9.  Show the same farmer's conversation and case history.
10. Open weather or market modules and demonstrate real sourced
    data---or clearly labelled unavailable/demo states.

Use fictional demo identities and sample records. Do not use real
farmers' personal information without consent.

------------------------------------------------------------------------

## 17. Definition of done

The MVP is ready for demonstration when:

-   [ ] The application opens reliably in the target browser.
-   [ ] Main navigation and mobile layout work.
-   [ ] Nepali text renders correctly.
-   [ ] Authentication and farmer profiles work.
-   [ ] Farms and crops can be created and retrieved.
-   [ ] Gemini calls happen securely on the server.
-   [ ] The AI assistant responds in Nepali and communicates
    uncertainty.
-   [ ] Conversation history persists across text and simulated voice
    channels.
-   [ ] Voice capability detection and text fallbacks work.
-   [ ] The simulated call uses real available audio input/output and
    releases the microphone when ended.
-   [ ] Crop-image analysis handles invalid uploads and uncertain
    results safely.
-   [ ] A farmer can create an expert case.
-   [ ] An authorized expert can review and respond to an assigned case.
-   [ ] Farmer data is isolated by security rules.
-   [ ] Weather and market information show source and timestamp---or
    are clearly marked unavailable.
-   [ ] No fake live data, fake call placement or untested success
    claims appear.
-   [ ] API keys and private credentials are not exposed.
-   [ ] Known limitations are documented.

------------------------------------------------------------------------

## 18. Known limitations and honest claims

The first version is a hackathon MVP. It should not claim:

-   That an in-app simulated call is a real phone call.
-   That browser speech recognition supports Nepali on every device.
-   That speech synthesis always has a natural Nepali voice.
-   That an AI image assessment is a laboratory-confirmed diagnosis.
-   That weather or market data is live unless a real source is
    connected and timestamped.
-   That a human expert is available immediately unless an actual
    service arrangement exists.
-   That the application is production-ready for large-scale deployment
    or sensitive real-world use.

A credible demonstration that explains its limitations is stronger than
a polished interface that misrepresents what works.

------------------------------------------------------------------------

## 19. Useful official resources

-   [Google AI Studio](https://aistudio.google.com/)
-   [Google AI Studio Build mode
    documentation](https://ai.google.dev/gemini-api/docs/aistudio-build-mode)
-   [Gemini API getting started](https://ai.google.dev/gemini-api/docs)
-   [Gemini API key creation](https://aistudio.google.com/app/apikey)
-   [Firebase Console](https://console.firebase.google.com/)
-   [Firebase pricing plans and
    quotas](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans)
-   [Firebase Authentication
    documentation](https://firebase.google.com/docs/auth)
-   [Cloud Firestore
    documentation](https://firebase.google.com/docs/firestore)
-   [Google Cloud Speech-to-Text supported
    languages](https://cloud.google.com/speech-to-text/docs/speech-to-text-supported-languages)
-   [GitHub](https://github.com/)

Check the official documentation before enabling a service because model
availability, supported regions, quotas and pricing can change.

------------------------------------------------------------------------

## 20. Project principle

**Build a dependable agricultural helper, not just an AI chatbot.**

The value of Smart Krishi comes from connecting the farmer's language,
farm context, crop information, conversation history and access to human
expertise in one consistent experience. Every feature should make it
easier for a farmer to understand a problem and take a safer,
better-informed next step.
