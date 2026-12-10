import type { Metadata } from "next";
import { SERVER_URL } from "@/constants";
import { formatDateDisplay } from "@/utils";
import type { PublicEvent } from "@/hooks/use-events";
import EventPageContent from "./_components/event-page-content";

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

/** The published event, for link previews. Null when it isn't public (draft, cancelled, bad id). */
async function fetchPublicEvent(id: string): Promise<PublicEvent | null> {
  try {
    const response = await fetch(`${SERVER_URL}/events/public/${encodeURIComponent(id)}`, {
      next: { revalidate: 300 },
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { data?: PublicEvent | null };
    return body.data ?? null;
  } catch {
    return null;
  }
}

/**
 * Organisers share this page's link (and a QR code to it) from the merchant dashboard, so give
 * WhatsApp, X, Facebook, iMessage and friends a proper preview: the event's photo, name, date
 * and place, instead of the site's generic title.
 */
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { id } = await searchParams;
  const eventId = typeof id === "string" ? id : undefined;
  const event = eventId ? await fetchPublicEvent(eventId) : null;
  if (!event) return { title: "Event" };

  const where = [...new Set([event.city, event.state].filter(Boolean))].join(", ");
  const when = event.startDate ? formatDateDisplay(event.startDate) : "";
  const summary = [when, where].filter(Boolean).join(" · ");
  const blurb = event.description?.replace(/\s+/g, " ").trim();
  const description = [summary, blurb ? blurb.slice(0, 160) + (blurb.length > 160 ? "…" : "") : "Get your tickets on SpinStrip."]
    .filter(Boolean)
    .join(". ");
  const images = event.images?.length ? [{ url: event.images[0], alt: event.name }] : undefined;

  return {
    title: event.name,
    description,
    openGraph: {
      type: "website",
      siteName: "SpinStrip",
      title: event.name,
      description,
      images,
    },
    twitter: {
      card: images ? "summary_large_image" : "summary",
      title: event.name,
      description,
      images: images?.map((image) => image.url),
    },
  };
}

export default function EventsPage() {
  return <EventPageContent />;
}
