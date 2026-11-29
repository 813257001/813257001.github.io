import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://htktdcrpyrathnedcgom.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_yG9x3QM1DImgamhRm_19kQ_az9urrRw";
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const $ = (id) => document.getElementById(id);
const state = { user: null, profile: null, authMode: "login", commentPostId: null, theme: "light" };
const escapeHTML = (value = "") => String(value).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const initials = (name = "T") => name.trim().slice(0,1).toUpperCase() || "T";
const avatarHTML = (profile, small = false) => {
  const cls = small ? "avatar avatar-small" : "avatar";
  return profile?.avatar_url
    ? `<div class="${cls}"><img src="${escapeHTML(profile.avatar_url)}" alt=""></div>`
    : `<div class="${cls}">${escapeHTML(initials(profile?.display_name || profile?.username))}</div>`;
};
const message = (id, text, error = false) => {
  const el = $(id); if (!el) return;
  el.textContent = text || ""; el.classList.toggle("error", !!error);
};
const friendlyError = (error) => {
  const raw = error?.message || "Something went wrong. Please try again.";
  if (/row-level security|permission denied/i.test(raw)) return "That action isn't allowed by this account's privacy settings.";
  if (/duplicate key|already exists/i.test(raw)) return "That username or item is already in use.";
  if (/network|fetch/i.test(raw)) return "Couldn't reach the server. Check your connection and try again.";
  return raw;
};
const timeAgo = (date) => {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 1000));
  if (seconds < 60) return "just now";
  if (seconds < 3600) return Math.floor(seconds/60) + "m ago";
  if (seconds < 86400) return Math.floor(seconds/3600) + "h ago";
  if (seconds < 604800) return Math.floor(seconds/86400) + "d ago";
  return new Date(date).toLocaleDateString(undefined,{month:"short",day:"numeric"});
};
const setAuthMode = (mode) => {
  state.authMode = mode;
  const signup = mode === "signup";
  $("loginTab").classList.toggle("active", !signup);
  $("signupTab").classList.toggle("active", signup);
  $("usernameField").classList.toggle("hidden", !signup);
  $("displayNameField").classList.toggle("hidden", !signup);
  $("username").required = signup;
  $("displayName").required = signup;
  $("authTitle").textContent = signup ? "Make a little space" : "Welcome back";
  $("authSubtitle").textContent = signup ? "Start with a name and a thought." : "Pick up where your thoughts left off.";
  $("authSubmit").innerHTML = signup ? 'Create account <span>↗</span>' : 'Log in <span>↗</span>';
  $("password").autocomplete = signup ? "new-password" : "current-password";
  message("authMessage","");
};
const showApp = (signedIn) => {
  $("authSection").classList.toggle("hidden", signedIn);
  $("appSection").classList.toggle("hidden", !signedIn);
  $("logoutBtn").classList.toggle("hidden", !signedIn);
};
const showView = (name) => {
  document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === name + "View"));
  document.querySelectorAll(".nav-item").forEach(v => v.classList.toggle("active", v.dataset.view === name));
  if (name === "profile") loadProfileView();
  if (name === "feed") loadFeed();
};
const setTheme = (dark) => {
  document.body.classList.toggle("dark", dark);
  $("darkToggle").checked = dark;
  $("themeToggle").textContent = dark ? "☀" : "☾";
  $("mobileThemeToggle").textContent = dark ? "☀" : "☾";
  try { localStorage.setItem("thoughtly-theme", dark ? "dark" : "light"); } catch {}
};
const updateAccountChrome = () => {
  const p = state.profile || {};
  $("sideDisplayName").textContent = p.display_name || p.username || "Your account";
  $("sideUsername").textContent = p.username ? "@" + p.username : "";
  $("sideAvatar").innerHTML = p.avatar_url ? `<img src="${escapeHTML(p.avatar_url)}" alt="">` : escapeHTML(initials(p.display_name || p.username));
  $("composerAvatar").innerHTML = p.avatar_url ? `<img src="${escapeHTML(p.avatar_url)}" alt="">` : escapeHTML(initials(p.display_name || p.username));
  $("privateToggle").checked = p.is_private !== false || p.account_mode === "kids";
  $("privateToggle").disabled = p.account_mode === "kids";
  $("modeBadge").textContent = p.account_mode === "normal" ? "Normal mode" : "Kids mode";
  $("modeDescription").textContent = p.account_mode === "normal" ? "13+ mode · privacy is still your choice." : "Private-by-default Kids mode.";
};
const loadOwnProfile = async () => {
  const { data, error } = await supabase.from("profiles").select("*").eq("id",state.user.id).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Your profile hasn't been created yet. Please contact the site administrator.");
  state.profile = data; updateAccountChrome();
};
const signOut = async () => { await supabase.auth.signOut(); state.user = null; state.profile = null; showApp(false); setAuthMode("login"); };
const setBusy = (button, busy, label) => { button.disabled = busy; if (busy) button.textContent = label || "Please wait…"; };

async function handleAuth(event) {
  event.preventDefault();
  const button = $("authSubmit"); setBusy(button,true,state.authMode === "signup" ? "Creating…" : "Logging in…");
  message("authMessage","");
  const email = $("email").value.trim();
  const password = $("password").value;
  try {
    if (state.authMode === "signup") {
      const username = $("username").value.trim().toLowerCase();
      const displayName = $("displayName").value.trim();
      if (!/^[a-z0-9_]{3,24}$/.test(username)) throw new Error("Use 3–24 characters: lowercase letters, numbers or underscores.");
      const { data: existing, error: lookupError } = await supabase.from("profiles").select("id").eq("username",username).maybeSingle();
      if (lookupError && !/permission|row-level/i.test(lookupError.message)) throw lookupError;
      if (existing) throw new Error("That username is already taken.");
      const { data, error } = await supabase.auth.signUp({email,password,options:{data:{username,display_name:displayName || username}}});
      if (error) throw error;
      if (!data.session) {
        message("authMessage","Account created. Check your email to confirm it, then log in.");
      } else {
        state.user = data.user; await loadOwnProfile(); showApp(true); await loadFeed();
      }
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({email,password});
      if (error) throw error;
      state.user = data.user; await loadOwnProfile(); showApp(true); await loadFeed();
    }
  } catch (error) { message("authMessage",friendlyError(error),true); }
  finally { button.disabled = false; button.innerHTML = state.authMode === "signup" ? 'Create account <span>↗</span>' : 'Log in <span>↗</span>'; }
}

async function getVisibleProfiles(ids) {
  const unique = [...new Set(ids.filter(Boolean))];
  if (!unique.length) return {};
  const { data, error } = await supabase.from("profiles").select("id,username,display_name,avatar_url,is_private,account_mode").in("id",unique);
  if (error) throw error;
  return Object.fromEntries((data || []).map(p => [p.id,p]));
}
async function loadFeed() {
  if (!state.user) return;
  $("posts").innerHTML = '<div class="loading-card panel"><span class="loader"></span> Gathering thoughts...</div>';
  try {
    const { data: posts, error } = await supabase.from("posts").select("id,user_id,content,created_at").order("created_at",{ascending:false}).limit(40);
    if (error) throw error;
    const profiles = await getVisibleProfiles((posts || []).map(p=>p.user_id));
    const visible = (posts || []).filter(p => p.user_id === state.user.id || (profiles[p.user_id] && profiles[p.user_id].account_mode === "normal" && profiles[p.user_id].is_private === false));
    if (!visible.length) {
      $("posts").innerHTML = '<div class="empty-note panel">It’s quiet here for now. Share the first thought 🌱</div>';
      return;
    }
    const ids = visible.map(p=>p.id);
    const [{data:likes}, {data:comments}, {data:myLikes}] = await Promise.all([
      supabase.from("likes").select("post_id").in("post_id",ids),
      supabase.from("comments").select("post_id").in("post_id",ids),
      supabase.from("likes").select("post_id").eq("user_id",state.user.id).in("post_id",ids)
    ]);
    const likeCounts = {}, commentCounts = {}, liked = new Set((myLikes||[]).map(x=>x.post_id));
    (likes||[]).forEach(x=>likeCounts[x.post_id]=(likeCounts[x.post_id]||0)+1);
    (comments||[]).forEach(x=>commentCounts[x.post_id]=(commentCounts[x.post_id]||0)+1);
    $("posts").innerHTML = visible.map(post => {
      const p = profiles[post.user_id] || (post.user_id === state.user.id ? state.profile : null) || {};
      const own = post.user_id === state.user.id;
      return `<article class="post-card" data-post="${post.id}"><div class="post-header">${avatarHTML(p,true)}<div class="post-author"><strong>${escapeHTML(p.display_name || p.username || "Thoughtly member")}</strong><span>@${escapeHTML(p.username || "member")}</span></div><span class="post-time">${timeAgo(post.created_at)}</span></div><p class="post-content">${escapeHTML(post.content)}</p><div class="post-actions"><button class="action-btn ${liked.has(post.id)?"liked":""}" data-like="${post.id}" type="button">${liked.has(post.id)?"♥":"♡"} ${likeCounts[post.id]||0} likes</button><button class="action-btn" data-comments="${post.id}" type="button">◷ ${commentCounts[post.id]||0} replies</button><span class="action-spacer"></span>${own?'<button class="action-btn delete-btn" data-delete="'+post.id+'" type="button">Delete</button>':""}</div></article>`;
    }).join("");
  } catch (error) { $("posts").innerHTML = `<div class="empty-note panel">${escapeHTML(friendlyError(error))}</div>`; }
}
async function createPost(event) {
  event.preventDefault();
  const content = $("postContent").value.trim();
  if (!content) return;
  const button = $("postForm").querySelector("button[type=submit]"); setBusy(button,true,"Sharing…");
  try {
    const { error } = await supabase.from("posts").insert({user_id:state.user.id,content});
    if (error) throw error;
    $("postContent").value = ""; $("charCount").textContent = "0 / 1,000"; message("postMessage","Your thought has been shared.");
    await loadFeed(); await loadProfileView();
  } catch (error) { message("postMessage",friendlyError(error),true); }
  finally { button.disabled=false; button.innerHTML='Share thought <span>↗</span>'; }
}
async function toggleLike(postId, button) {
  button.disabled = true;
  try {
    const {data:existing,error:readError} = await supabase.from("likes").select("post_id").eq("post_id",postId).eq("user_id",state.user.id).maybeSingle();
    if (readError) throw readError;
    const result = existing
      ? await supabase.from("likes").delete().eq("post_id",postId).eq("user_id",state.user.id)
      : await supabase.from("likes").insert({post_id:postId,user_id:state.user.id});
    if (result.error) throw result.error;
    await loadFeed();
  } catch(error) { message("postMessage",friendlyError(error),true); }
  finally { button.disabled=false; }
}
async function deletePost(postId) {
  if (!confirm("Delete this thought? This can't be undone.")) return;
  const {error} = await supabase.from("posts").delete().eq("id",postId).eq("user_id",state.user.id);
  if (error) message("postMessage",friendlyError(error),true); else { await loadFeed(); await loadProfileView(); }
}
async function openComments(postId) {
  state.commentPostId = postId;
  $("commentsModal").classList.remove("hidden");
  $("commentsList").innerHTML = '<p class="empty-note">Loading replies…</p>';
  const {data:comments,error} = await supabase.from("comments").select("id,user_id,content,created_at").eq("post_id",postId).order("created_at",{ascending:true}).limit(80);
  if (error) { $("commentsList").innerHTML = `<p class="empty-note">${escapeHTML(friendlyError(error))}</p>`; return; }
  const profiles = await getVisibleProfiles((comments||[]).map(c=>c.user_id));
  $("commentsList").innerHTML = comments?.length ? comments.map(c=>{
    const p=profiles[c.user_id]||{}; return `<div class="comment-item"><strong>${escapeHTML(p.display_name||p.username||"Member")} · ${timeAgo(c.created_at)}</strong><p>${escapeHTML(c.content)}</p></div>`;
  }).join("") : '<p class="empty-note">No replies yet. Start a kind conversation.</p>';
}
async function submitComment(event) {
  event.preventDefault(); const content=$("commentContent").value.trim(); if(!content||!state.commentPostId)return;
  const {error}=await supabase.from("comments").insert({post_id:state.commentPostId,user_id:state.user.id,content});
  if(error){message("commentMessage",friendlyError(error),true);return;}
  $("commentContent").value=""; message("commentMessage","Reply added."); await openComments(state.commentPostId); await loadFeed();
}
async function loadProfileView() {
  if (!state.profile) return;
  const p=state.profile;
  const [{data:posts},{count:followers},{count:following}] = await Promise.all([
    supabase.from("posts").select("id,user_id,content,created_at").eq("user_id",state.user.id).order("created_at",{ascending:false}).limit(30),
    supabase.from("follows").select("*",{count:"exact",head:true}).eq("following_id",state.user.id).eq("status","accepted"),
    supabase.from("follows").select("*",{count:"exact",head:true}).eq("follower_id",state.user.id).eq("status","accepted")
  ]);
  $("profileCard").innerHTML = `<div class="profile-top">${avatarHTML(p)}<div><h2>${escapeHTML(p.display_name||p.username)}</h2><p>@${escapeHTML(p.username||"")}</p></div></div><p class="profile-bio">${escapeHTML(p.bio||"No bio yet. Add a little introduction.")}</p><div class="profile-stats"><div><strong>${posts?.length||0}</strong><span>THOUGHTS</span></div><div><strong>${followers||0}</strong><span>FOLLOWERS</span></div><div><strong>${following||0}</strong><span>FOLLOWING</span></div></div>`;
  if (!posts?.length) { $("myPosts").innerHTML='<div class="empty-note panel">Your thoughts will appear here.</div>'; return; }
  $("myPosts").innerHTML=posts.map(post=>`<article class="post-card"><div class="post-header">${avatarHTML(p,true)}<div class="post-author"><strong>${escapeHTML(p.display_name||p.username)}</strong><span>@${escapeHTML(p.username)}</span></div><span class="post-time">${timeAgo(post.created_at)}</span></div><p class="post-content">${escapeHTML(post.content)}</p><div class="post-actions"><button class="action-btn" data-comments="${post.id}" type="button">◷ Replies</button><span class="action-spacer"></span><button class="action-btn delete-btn" data-delete="${post.id}" type="button">Delete</button></div></article>`).join("");
}
async function searchPeople() {
  const term=$("searchInput").value.trim().toLowerCase();
  if(term.length<2){$("searchResults").innerHTML='<p class="empty-note">Enter at least 2 characters.</p>';return;}
  $("searchResults").innerHTML='<p class="empty-note">Searching…</p>';
  const {data,error}=await supabase.from("profiles").select("id,username,display_name,avatar_url,is_private,account_mode").ilike("username",term+"%").neq("id",state.user.id).eq("account_mode","normal").eq("is_private",false).limit(20);
  if(error){$("searchResults").innerHTML=`<p class="empty-note">${escapeHTML(friendlyError(error))}</p>`;return;}
  if(!data?.length){$("searchResults").innerHTML='<p class="empty-note">No public profiles found. Try another username.</p>';return;}
  const {data:myFollows,error:followError}=await supabase.from("follows").select("following_id,status").eq("follower_id",state.user.id);
  if(followError){$("searchResults").innerHTML=`<p class="empty-note">${escapeHTML(friendlyError(followError))}</p>`;return;}
  const followed=new Set((myFollows||[]).map(f=>f.following_id));
  $("searchResults").innerHTML=data.map(p=>`<article class="person-card">${avatarHTML(p,true)}<div class="person-info"><strong>${escapeHTML(p.display_name||p.username)}</strong><span>@${escapeHTML(p.username)}</span></div><button class="button ${followed.has(p.id)?"button-soft":"button-primary"}" data-follow="${p.id}" type="button">${followed.has(p.id)?"Following":"Follow"}</button></article>`).join("");
}
async function toggleFollow(userId, button) {
  button.disabled=true;
  try {
    const {data:existing,error:readError}=await supabase.from("follows").select("follower_id,following_id").eq("follower_id",state.user.id).eq("following_id",userId).maybeSingle();
    if(readError)throw readError;
    if(existing){
      const {error}=await supabase.from("follows").delete().eq("follower_id",state.user.id).eq("following_id",userId);
      if(error)throw error;
      button.textContent="Follow";button.className="button button-primary";
    }else{
      const {error}=await supabase.from("follows").insert({follower_id:state.user.id,following_id:userId,status:"accepted"});
      if(error)throw error;
      button.textContent="Following";button.className="button button-soft";
    }
  }catch(error){message("profileMessage",friendlyError(error),true);}
  finally{button.disabled=false;}
}
async function saveProfile(event) {
  event.preventDefault(); const display_name=$("editDisplayName").value.trim(); const bio=$("editBio").value.trim();
  if(!display_name){message("profileMessage","Display name can't be empty.",true);return;}
  const button=$("profileForm").querySelector('button[type="submit"]');setBusy(button,true,"Saving…");
  try {
    let avatar_url=state.profile.avatar_url;
    const file=$("avatarFile").files?.[0];
    if(file){
      if(file.size>2*1024*1024)throw new Error("Please choose an image smaller than 2 MB.");
      if(!["image/jpeg","image/png","image/webp"].includes(file.type))throw new Error("Choose a JPG, PNG or WebP image.");
      const ext=file.type==="image/png"?"png":file.type==="image/webp"?"webp":"jpg";
      const path=`${state.user.id}/avatar-${Date.now()}.${ext}`;
      const {error:uploadError}=await supabase.storage.from("avatars").upload(path,file,{upsert:true,contentType:file.type});
      if(uploadError)throw new Error("Avatar storage isn't configured yet. Create a public 'avatars' bucket in Supabase Storage, then try again.");
      const {data}=supabase.storage.from("avatars").getPublicUrl(path); avatar_url=data.publicUrl;
    }
    const {data,error}=await supabase.from("profiles").update({display_name,bio,avatar_url}).eq("id",state.user.id).select().single();
    if(error)throw error;
    state.profile=data;updateAccountChrome();$("editModal").classList.add("hidden");await loadProfileView();message("profileMessage","");
  } catch(error){message("profileMessage",friendlyError(error),true);}
  finally{button.disabled=false;button.textContent="Save changes";}
}
async function updatePrivacy() {
  if(state.profile.account_mode==="kids"){ $("privateToggle").checked=true; return; }
  const value=$("privateToggle").checked;
  const {data,error}=await supabase.from("profiles").update({is_private:value}).eq("id",state.user.id).select().single();
  if(error){$("privateToggle").checked=state.profile.is_private;message("profileMessage",friendlyError(error),true);return;}
  state.profile=data;updateAccountChrome();
}

document.addEventListener("click", async (event) => {
  const like=event.target.closest("[data-like]"); if(like){await toggleLike(like.dataset.like,like);return;}
  const del=event.target.closest("[data-delete]"); if(del){await deletePost(del.dataset.delete);return;}
  const comments=event.target.closest("[data-comments]"); if(comments){await openComments(comments.dataset.comments);return;}
  const follow=event.target.closest("[data-follow]"); if(follow){await toggleFollow(follow.dataset.follow,follow);return;}
  if(event.target.closest("[data-close-modal]")) $("editModal").classList.add("hidden");
  if(event.target.closest("[data-close-comments]")) $("commentsModal").classList.add("hidden");
});
document.querySelectorAll("[data-close-modal]").forEach(el=>el.addEventListener("click",()=> $("editModal").classList.add("hidden")));
document.querySelectorAll("[data-close-comments]").forEach(el=>el.addEventListener("click",()=> $("commentsModal").classList.add("hidden")));
$("loginTab").addEventListener("click",()=>setAuthMode("login"));
$("signupTab").addEventListener("click",()=>setAuthMode("signup"));
$("authForm").addEventListener("submit",handleAuth);
$("postForm").addEventListener("submit",createPost);
$("postContent").addEventListener("input",()=>{$("charCount").textContent=$("postContent").value.length.toLocaleString()+" / 1,000";});
$("refreshBtn").addEventListener("click",loadFeed);
$("searchBtn").addEventListener("click",searchPeople);
$("searchInput").addEventListener("keydown",e=>{if(e.key==="Enter")searchPeople();});
$("commentForm").addEventListener("submit",submitComment);
$("profileForm").addEventListener("submit",saveProfile);
$("privateToggle").addEventListener("change",updatePrivacy);
$("editProfileBtn").addEventListener("click",()=>{$("editDisplayName").value=state.profile.display_name||"";$("editBio").value=state.profile.bio||"";$("avatarFile").value="";$("editModal").classList.remove("hidden");});
$("themeToggle").addEventListener("click",()=>setTheme(!document.body.classList.contains("dark")));
$("mobileThemeToggle").addEventListener("click",()=>setTheme(!document.body.classList.contains("dark")));
$("darkToggle").addEventListener("change",e=>setTheme(e.target.checked));
$("logoutBtn").addEventListener("click",signOut);$("sideLogout").addEventListener("click",signOut);$("settingsLogout").addEventListener("click",signOut);
document.querySelectorAll(".nav-item").forEach(btn=>btn.addEventListener("click",()=>showView(btn.dataset.view)));

try { setTheme(localStorage.getItem("thoughtly-theme")==="dark"); } catch { setTheme(false); }
setAuthMode("login");
const {data:{session}}=await supabase.auth.getSession();
if(session){
  state.user=session.user;
  try{await loadOwnProfile();showApp(true);await loadFeed();}
  catch(error){message("authMessage",friendlyError(error),true);showApp(false);}
}
supabase.auth.onAuthStateChange(async (_event,session)=>{
  if(!session){state.user=null;state.profile=null;showApp(false);return;}
  if(state.user?.id===session.user.id)return;
  state.user=session.user;
  try{await loadOwnProfile();showApp(true);await loadFeed();}
  catch(error){showApp(false);message("authMessage",friendlyError(error),true);}
});
