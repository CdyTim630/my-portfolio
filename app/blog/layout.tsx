import { ReactNode } from "react";
import PersonalThemeSwitcher from "@/components/personal/PersonalThemeSwitcher";
// The blog wears the home page's tokens, navigation, stops and buttons.
import "@/components/personal/home.css";
import "@/components/blog/blog.css";

export default function BlogLayout({ children }: { children: ReactNode }) {
  return (
    <PersonalThemeSwitcher>
      <div className="blog-theme">{children}</div>
    </PersonalThemeSwitcher>
  );
}
