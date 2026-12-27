import { Suspense } from "react";
import { Toaster } from "react-hot-toast";
import ClientOnly from "./components/ClientOnly";
import HistoryTransitions from "./components/HistoryTransitions";
import Loader from "./components/Loader";
import Navbar from "./components/navbar/Navbar";
import "./globals.css";
import { Nunito } from "next/font/google";
import getCurrentUser from "./actions/getCurrentUser";
import LoginModal from "./components/modals/LoginModal";
import RegisterModal from "./components/modals/RegisterModal";
import RentModal from "./components/modals/RentModal";
import SearchModal from "./components/modals/SearchModal";

const font = Nunito({ subsets: ["latin"] });

export const metadata = {
  title: "Airbnb clone",
  description: "Airbnb app for vacation rentals",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const currentUser = await getCurrentUser();

  return (
    <html lang="en">
      <body className={font.className}>
        <HistoryTransitions />
        <ClientOnly>
          <Toaster containerStyle={{ viewTransitionName: "toasts" }} />
          <RentModal />
          <SearchModal />
          <RegisterModal />
          <LoginModal />
          <Navbar currentUser={currentUser} />
          <div className="pb-20 pt-28">
            {/* Instead of a loading.tsx, which would also replace the page being
                left. This one only shows on the first visit; after that the page
                stays until the next is ready, so photos can move between them. */}
            <Suspense fallback={<Loader />}>{children}</Suspense>
          </div>
        </ClientOnly>
      </body>
    </html>
  );
}
