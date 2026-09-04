import { Link } from "react-router-dom";
import SectionHeading from "../components/SectionHeading";

interface PageContent {
  title: string;
  lede: string;
  sections: { h: string; p: string[] }[];
}

const PAGES: Record<string, PageContent> = {
  about: {
    title: "About Amble",
    lede:
      "We think trip planning should feel like a great conversation with someone who's been there — not a spreadsheet marathon.",
    sections: [
      {
        h: "Why we built it",
        p: [
          "Most trip-planning starts with forty browser tabs and ends with one spreadsheet nobody wants to look at. Amble turns the messy middle into a conversation: you describe the trip the way you'd tell a friend, and an AI builds a structured, day-by-day plan you can actually react to.",
          "The result is an itinerary that respects your budget, pace and travel style — and that you can keep shaping until it feels exactly right.",
        ],
      },
      {
        h: "Humans in the loop",
        p: [
          "AI is brilliant at drafts and terrible at the last mile — the boutique hotel that's actually above a nightclub, the train strike workaround, the table that's worth the wait. So when it matters, you can hand your plan to a real human expert who lives where you're going.",
        ],
      },
      {
        h: "This demo",
        p: [
          "Amble is an original concept implementation. Sample trips, testimonials and expert profiles are placeholder content created to demonstrate the product experience.",
        ],
      },
    ],
  },
  contact: {
    title: "Contact us",
    lede: "Questions, feedback or partnership ideas — we'd love to hear from you.",
    sections: [
      {
        h: "Talk to a person",
        p: [
          "For trip help, use the expert request form and a specialist will get back to you within 24 hours.",
          "For everything else: hello@amble.example — we read every message. (Sample contact info for the demo.)",
        ],
      },
    ],
  },
  blog: {
    title: "The Amble Journal",
    lede: "Notes on slow travel, smarter planning and the places we keep going back to.",
    sections: [
      {
        h: "How we plan a 7-day city trip in 60 seconds",
        p: [
          "There's a formula hiding in every great short city break: a strong first evening, one anchor day, room to wander. Here's how our planner applies it — and where it always leaves the itinerary open for you.",
          "(Sample editorial content for the demo.)",
        ],
      },
      {
        h: "Budget bands, decoded",
        p: [
          "What 'comfortable' really buys you in Lisbon versus Tokyo — and how to set a band that keeps the trip fun instead of stressful. (More sample words.)",
        ],
      },
    ],
  },
  privacy: {
    title: "Privacy policy",
    lede: "A short, honest summary — the demo stores your trips locally and never sells data.",
    sections: [
      {
        h: "What we collect",
        p: [
          "Account details you provide (email, name), trip content you enter, and basic analytics. Passwords are stored hashed, never in plain text.",
        ],
      },
      {
        h: "How AI fits in",
        p: [
          "When you build or refine a trip, the text you send is processed by the configured LLM provider to generate your itinerary. We keep the conversation so you can pick up where you left off.",
        ],
      },
      {
        h: "Your control",
        p: [
          "You can delete any trip at any time, or delete your account by contacting us. This is a demo privacy policy for illustration.",
        ],
      },
    ],
  },
  terms: {
    title: "Terms of service",
    lede: "The short version: plans are suggestions, prices move, and this demo doesn't book anything.",
    sections: [
      {
        h: "Itineraries are estimates",
        p: [
          "Amble's plans, costs and suggestions are for inspiration and planning. Verify availability, prices, hours and travel requirements before booking. Amble (demo) does not sell flights, hotels or activities and takes no booking fees.",
        ],
      },
      {
        h: "Sample content",
        p: [
          "Trip examples, testimonials and expert profiles are placeholder content for demonstration and may not reflect real services.",
        ],
      },
    ],
  },
};

export default function InfoPage({ page }: { page: string }) {
  const content = PAGES[page];
  if (!content) {
    return (
      <div className="shell py-20 text-center">
        <h1 className="font-display text-3xl font-semibold text-ink">Page not found</h1>
        <Link to="/" className="btn-primary mt-6">
          Back home
        </Link>
      </div>
    );
  }
  return (
    <div className="shell max-w-3xl py-16">
      <SectionHeading eyebrow="Amble" title={content.title} subtitle={content.lede} />
      <div className="mt-10 space-y-10">
        {content.sections.map((s) => (
          <section key={s.h}>
            <h2 className="font-display text-xl font-semibold text-ink">{s.h}</h2>
            {s.p.map((para, i) => (
              <p key={i} className="mt-3 leading-relaxed text-clay">
                {para}
              </p>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
