import { Container } from "@/components/layout/container";
import { home } from "@/content/en/home";

export default function HomePage() {
  return (
    <Container className="py-12 md:py-20">
      <h1 className="text-display font-extrabold text-navy-900">{home.placeholder.title}</h1>
      <p className="mt-4 max-w-prose text-body-lg text-text-secondary">{home.placeholder.body}</p>
    </Container>
  );
}
