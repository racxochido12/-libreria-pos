import { useContext } from "react";
import { ColaContext } from "./ColaContext";

export function useCola() {
  const ctx = useContext(ColaContext);
  if (!ctx) throw new Error("useCola debe usarse dentro de ColaProvider");
  return ctx;
}
