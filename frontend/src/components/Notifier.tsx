"use client";
import { createContext, useCallback, useContext, useState } from "react";
import Snackbar from "@mui/material/Snackbar";
import Alert, { AlertColor } from "@mui/material/Alert";

type Notify = (message: string, severity?: AlertColor) => void;

const NotifierContext = createContext<Notify>(() => {});

export const useNotify = () => useContext(NotifierContext);

export function NotifierProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<{ message: string; severity: AlertColor; key: number } | null>(
    null,
  );
  const notify = useCallback<Notify>(
    (message, severity = "success") => setState({ message, severity, key: Date.now() }),
    [],
  );
  return (
    <NotifierContext.Provider value={notify}>
      {children}
      <Snackbar
        key={state?.key}
        open={!!state}
        autoHideDuration={4000}
        onClose={() => setState(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert severity={state?.severity} variant="filled" onClose={() => setState(null)}>
          {state?.message}
        </Alert>
      </Snackbar>
    </NotifierContext.Provider>
  );
}
