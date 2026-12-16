"use client";

import { useUser } from "./context/UserContext";
import BottomBarPublic from "./components/BottomBarPublic";
import WhatsAppFloatingButton from "./components/WhatsAppFloatingButton";

export default function HomeClient() {
  const { isLogged } = useUser();

  return (
    <>
      {!isLogged && <BottomBarPublic />}
      <WhatsAppFloatingButton />
    </>
  );
}
