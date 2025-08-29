// @refresh reload
import { mount, StartClient } from "@solidjs/start/client";

const root = document.getElementById("app");

if (!root) throw new Error("Root app is not mounted!");

mount(() => <StartClient />, root);
