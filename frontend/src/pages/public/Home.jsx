import { Link } from "react-router-dom";

export default function Home() {
  return (
    <section className="max-w-7xl mx-auto px-6 py-24 text-center">
      <h1 className="text-5xl font-bold text-primary">
        Welcome to Vigor
      </h1>

      <p className="mt-4 text-lg text-muted">
        Discover free outdoor gyms near you.
      </p>

      <Link
        to="/gyms"
        className="inline-block mt-8 bg-primary hover:bg-primary-hover text-white px-6 py-3 rounded-lg"
      >
        Explore Gyms
      </Link>
    </section>
  );
}