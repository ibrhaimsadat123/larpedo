# Larpedo — The Internet's LARP Detector
![Larpedo checking a claim](public/screenshot.png)
![Larpedo checking a claim](public/larpedo.png)

## What is Larpedo, and why did I make it?

The internet feels off these days. I miss the old internet, where everything felt human. The AI-fication of the internet has stripped away much of that authenticity. Everyone on LinkedIn speaks LinkedIn language, generating paragraphs of slop to explain something incredibly simple. Every minor achievement is exaggerated to the max, and it genuinely annoys me.

So, I built **Larpedo**.

Larpedo is an AI-powered claim verification tool that searches the internet to separate factual claims from exaggerations, misleading statements, and outright LARP.

It extracts claims from text, screenshots, social media posts, and videos, searches for supporting or contradictory evidence, and evaluates whether the sources are independent or self-reported. Every quotation is checked against the page text returned by the search engine. If no independent evidence is found, it performs a secondary search.

It also provides a LARP score, detailed verdicts, source citations, and an explanation of what additional evidence would settle an unverified claim.

## How to run it

**1. Clone the repository**

```bash
git clone https://github.com/ibrhaimsadat123/larpedo
cd larpedo
```

**2. Install the dependencies**

```bash
npm install
```

**3. Configure your environment variables**

Create a `.env.local` file in the project's root directory and add your Hack Club AI API key:

```env
HACKCLUB_API_KEY=your_api_key_here
```

You will need your own Hack Club AI API key. Hack Club AI is only available to people aged 18 and under.

**4. Start the development server**

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

## Current limitations

- Larpedo relies on publicly accessible information from the open web.
- It cannot directly open links from Instagram, LinkedIn, or X. However, screenshots and video uploads can be used instead.
- Video analysis is limited to clips of up to five minutes.
- Longer YouTube videos are currently analysed using their title and channel information rather than full transcripts.
- Urdu speech recognition has not yet been tested.
- A lack of independent evidence does not necessarily mean a claim is false.
- AI-generated verdicts can still contain errors and should not be treated as definitive proof.

## AI tools used

- **Claude:** Used for writing code, debugging, implementing features, and refining the application's architecture.
- **Claude Haiku:** Powers claim evaluation, evidence analysis, LARP scoring, and verdict generation through Hack Club AI.
- **Exa:** Handles web searches and evidence retrieval through Hack Club AI.
- **Gemini:** Used for multimodal analysis, video transcription, and extracting on-screen text.
- **Hack Club AI API:** Provides access to the models and search capabilities powering Larpedo.
- **Whisper:** Used during earlier development for audio transcription before being replaced by Gemini.
