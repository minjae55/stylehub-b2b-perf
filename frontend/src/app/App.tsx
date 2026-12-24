import { RouterProvider } from "react-router";
import { router } from "./routes";
import { Toaster } from "react-hot-toast";
import { Toaster as MessageToaster } from "sonner";
import { useAuthTabSync } from "@/store/useAuthTabSync";

export default function App() {
  useAuthTabSync();

  return (
      <>
        <Toaster position="top-right" />
        <MessageToaster position="top-center" richColors closeButton />
        <RouterProvider router={router} />
      </>
  );
}