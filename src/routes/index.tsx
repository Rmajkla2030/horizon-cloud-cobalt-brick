import { createFileRoute } from "@tanstack/react-router";
import { RuntimeApp } from "@/components/glitch/RuntimeApp";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <RuntimeApp />;
}
