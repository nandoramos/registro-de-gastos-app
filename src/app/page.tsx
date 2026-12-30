import PrivateHome from "./privado/page";
import PrivateLayout from "./privado/layout";

export const dynamic = "force-dynamic";

export default function Home() {
  return (
    <PrivateLayout>
      <PrivateHome />
    </PrivateLayout>
  );
}
