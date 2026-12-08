import Link from "next/link";

export default function NotFound() {
  return (
    <section className="flex min-h-[80vh] items-center bg-charcoal pt-24 text-ivory">
      <div className="container-x text-center">
        <p className="eyebrow !text-gold">404</p>
        <h1 className="mt-4 text-5xl">This page has drifted off the mat</h1>
        <p className="mt-4 text-ivory/70">The page you're looking for doesn't exist or has moved.</p>
        <div className="mt-10 flex justify-center gap-3">
          <Link href="/" className="btn-gold">Back home</Link>
          <Link href="/schedule" className="btn-light">View schedule</Link>
        </div>
      </div>
    </section>
  );
}
