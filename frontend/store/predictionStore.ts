import { create } from "zustand";

type Severity = string;

interface PredictionState {
  severity: Severity;
  showAlert: boolean;
  setSeverity: (severity: Severity) => void;
  closeAlert: () => void;
}

export const usePredictionStore = create<PredictionState>((set) => ({
  severity: "",
  showAlert: false,
  setSeverity: (severity) =>
    set({
      severity,
      showAlert: String(severity).toUpperCase() === "HIGH",
    }),
  closeAlert: () => set({ showAlert: false }),
}));
