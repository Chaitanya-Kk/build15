import { renderToString } from "react-dom/server";
import Home from "@/app/page";

export { event } from "@/lib/event";
export { introBootstrap } from "@/lib/intro";
export const renderHome = () => renderToString(<Home />);
