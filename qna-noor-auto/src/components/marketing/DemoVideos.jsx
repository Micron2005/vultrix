// Short, silent screen-recording demos (captions are burned into the video).
// Desktop gets the 16:9 cut, phones get the 9:16 cut. preload="none" + a
// poster means neither file downloads until the visitor presses play.

export const DEMO_VIDEOS = {
  "ro-to-paid": {
    title: "Repair order to paid, in 20 seconds",
    caption: "Write the RO, see past tickets for the vehicle, send the link, get paid by card.",
    base: "/videos/a1-shop-ro-to-paid",
  },
  inspection: {
    title: "Digital inspection your customer can see",
    caption: "Rate each item, snap a photo, and send a clean report the customer can approve from.",
    base: "/videos/a2-shop-inspection",
  },
};

function DemoVideo({ id }) {
  const v = DEMO_VIDEOS[id];
  if (!v) return null;
  return (
    <figure className="min-w-0">
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-950 shadow-sm">
        <video
          className="hidden w-full sm:block"
          controls
          muted
          playsInline
          preload="none"
          poster={`${v.base}-desktop.jpg`}
          aria-label={v.title}
        >
          <source src={`${v.base}-desktop.mp4`} type="video/mp4" />
        </video>
        <video
          className="mx-auto block w-full max-w-xs sm:hidden"
          controls
          muted
          playsInline
          preload="none"
          poster={`${v.base}-phone.jpg`}
          aria-label={v.title}
        >
          <source src={`${v.base}-phone.mp4`} type="video/mp4" />
        </video>
      </div>
      <figcaption className="mt-3">
        <div className="font-semibold text-zinc-900">{v.title}</div>
        <div className="text-sm text-zinc-600">{v.caption}</div>
      </figcaption>
    </figure>
  );
}

export default function DemoVideos({
  ids = ["ro-to-paid", "inspection"],
  kicker = "See it work",
  title = "Real screens, no sales call",
  className = "bg-white border-t border-zinc-200",
}) {
  return (
    <section id="demo" className={`scroll-anchor ${className}`}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="text-sm font-semibold text-[var(--vx-accent,#d97706)] uppercase tracking-wide">{kicker}</div>
        <h2 className="mt-3 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-900 max-w-2xl">{title}</h2>
        <div className={`mt-10 grid grid-cols-1 gap-8 ${ids.length > 1 ? "lg:grid-cols-2" : "max-w-3xl"}`}>
          {ids.map((id) => (
            <DemoVideo key={id} id={id} />
          ))}
        </div>
      </div>
    </section>
  );
}
