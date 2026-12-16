import { requireUser } from "@/lib/auth";
import AppShell from "@/components/AppShell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <>
      <AppShell user={user}>{children}</AppShell>
      <script
        dangerouslySetInnerHTML={{
          __html:
            "try{if(localStorage.getItem('rucola_theme')==='light'){document.body.classList.add('theme-light');document.documentElement.style.colorScheme='light';}}catch(e){}",
        }}
      />
    </>
  );
}
