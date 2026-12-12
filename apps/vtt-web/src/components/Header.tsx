import { useAuth } from "../auth.tsx";
import { Link } from "../router.tsx";
import { supabase } from "../supabase.ts";
import { useAsync } from "../hooks.ts";
import { Avatar } from "./Ui.tsx";

export function Header() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const profile = useAsync(async () => {
    if (!userId) return null;
    const { data } = await supabase.from("profiles").select("display_name, avatar_url").eq("user_id", userId).maybeSingle();
    return data;
  }, [userId]);

  return (
    <header className="topbar">
      <Link to="/" className="brand">
        <img src="/icon.svg" alt="" width={28} height={28} />
        <span>Encruzilhada</span>
      </Link>
      {session && (
        <div className="topbar-user">
          {profile.data && <Avatar name={profile.data.display_name} url={profile.data.avatar_url} />}
          <span className="topbar-name">{profile.data?.display_name ?? ""}</span>
          <button className="button button-ghost" onClick={() => supabase.auth.signOut()}>
            Sair
          </button>
        </div>
      )}
    </header>
  );
}
