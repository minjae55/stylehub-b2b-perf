import { RouterProvider } from "react-router";
import { router } from "./routes";
import { Toaster } from "react-hot-toast";
import { useAuthTabSync } from "@/store/useAuthTabSync";

export default function App() {
  useAuthTabSync();

  return (
      <>
        <Toaster position="top-right" />
        <RouterProvider router={router} />
      </>
  );
}