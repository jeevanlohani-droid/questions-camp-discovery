import { Link } from "@tanstack/react-router";
import { CalendarDays, MapPin, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { courseArtwork } from "@/lib/brand";
import { CATEGORIES, FORMATS, formatAges, formatDates, formatPrice, labelFor, type ListingWithProvider } from "@/lib/marketplace";

export function ListingCard({ listing }: { listing: ListingWithProvider }) {
  const artwork = courseArtwork(listing.course);
  return (
    <Link
      to="/listings/$id"
      params={{ id: listing.id }}
      className="group flex flex-col overflow-hidden rounded-lg border border-border bg-card transition hover:-translate-y-0.5 hover:border-primary/40"
    >
      <img src={artwork.src} alt={artwork.alt} className="aspect-[2/1] w-full object-cover" loading="lazy" />
      <div className="flex flex-1 flex-col p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">{labelFor(CATEGORIES, listing.category)}</Badge>
        <Badge variant="outline">{labelFor(FORMATS, listing.format)}</Badge>
      </div>
      <h3 className="mt-3 text-xl font-semibold leading-snug group-hover:text-primary">{listing.title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">by {listing.provider?.display_name || "Provider"}</p>
      <div className="mt-4 space-y-1.5 text-sm text-muted-foreground">
        <p className="flex items-center gap-2"><Users className="h-4 w-4 shrink-0" aria-hidden />{formatAges(listing.age_min, listing.age_max)}</p>
        <p className="flex items-center gap-2"><CalendarDays className="h-4 w-4 shrink-0" aria-hidden />{formatDates(listing.start_date, listing.end_date)}</p>
        {listing.location && <p className="flex items-center gap-2"><MapPin className="h-4 w-4 shrink-0" aria-hidden /><span className="truncate">{listing.location}</span></p>}
      </div>
      <p className="mt-auto pt-4 font-semibold text-primary">{formatPrice(listing.price_cents, listing.price_unit, listing.billing_months)}</p>
      </div>
    </Link>
  );
}
