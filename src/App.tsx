import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import "./App.css";

type IndianLanguage = { code: string; label: string };
type SongStyle = "Bollywood" | "Classical Fusion" | "Devotional" | "Indie Pop" | "Folk" | "Rap";
type Mood = "Happy" | "Romantic" | "Sad" | "Motivational" | "Calm";
type TabKey = "voice" | "speak" | "studio";
type Era = "90s" | "2000s" | "Modern" | "Retro";

type VoiceProfile = {
  id: string;
  name: string;
  language: string;
  pitch: number;
  rate: number;
  volume: number;
  voiceURI?: string;
  sampleFileName?: string;
};

type AppUser = { name: string; email: string; password: string };

type SongKnowledge = {
  style: SongStyle;
  insight: string;
  recommendedTaal: string;
  instruments: string[];
  scaleHint: string;
};

const USERS_KEY = "voice_clone_users";
const SESSION_KEY = "voice_clone_session";

const INDIAN_LANGUAGES: IndianLanguage[] = [
  { code: "hi-IN", label: "Hindi" },
  { code: "bn-IN", label: "Bengali" },
  { code: "ta-IN", label: "Tamil" },
  { code: "te-IN", label: "Telugu" },
  { code: "mr-IN", label: "Marathi" },
  { code: "gu-IN", label: "Gujarati" },
  { code: "kn-IN", label: "Kannada" },
  { code: "ml-IN", label: "Malayalam" },
  { code: "pa-IN", label: "Punjabi" },
  { code: "ur-IN", label: "Urdu" },
  { code: "as-IN", label: "Assamese" },
  { code: "or-IN", label: "Odia" },
];

const SONG_KNOWLEDGE: SongKnowledge[] = [
  {
    style: "Bollywood",
    insight: "Hook-first melody with emotional progression and punchy chorus.",
    recommendedTaal: "Keherva (8 beat)",
    instruments: ["Tabla", "Strings", "Pads", "Bass"],
    scaleHint: "Major with cinematic modulation",
  },
  {
    style: "Classical Fusion",
    insight: "Blend raga phrasing with modern rhythmic arrangement.",
    recommendedTaal: "Teen Taal (16 beat)",
    instruments: ["Sitar", "Tanpura", "Tabla", "Synth"],
    scaleHint: "Raga-inspired phrasing",
  },
  {
    style: "Devotional",
    insight: "Simple repetitive phrases and call-response vocal feeling.",
    recommendedTaal: "Dadra (6 beat)",
    instruments: ["Harmonium", "Tabla", "Flute", "Choir Pad"],
    scaleHint: "Warm major pentatonic",
  },
  {
    style: "Indie Pop",
    insight: "Minimal groove, strong topline, modern chorus layers.",
    recommendedTaal: "4/4 Pop Groove",
    instruments: ["Acoustic Guitar", "Drums", "Bass", "Keys"],
    scaleHint: "Minor-to-major lift in chorus",
  },
  {
    style: "Folk",
    insight: "Earthy rhythm loops and storytelling lyric structure.",
    recommendedTaal: "Keherva Folk",
    instruments: ["Dholak", "Bansuri", "Manjira", "Drone"],
    scaleHint: "Modal folk scale",
  },
  {
    style: "Rap",
    insight: "Tight rhythmic cadence, low-end beat, minimal harmony.",
    recommendedTaal: "Trap 4/4",
    instruments: ["808 Bass", "Hi-hat", "Kick", "Pluck"],
    scaleHint: "Minor scale",
  },
];

const uid = () => globalThis.crypto?.randomUUID?.() ?? `id-${Date.now()}-${Math.random()}`;

const readUsers = (): AppUser[] => {
  const raw = localStorage.getItem(USERS_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as AppUser[];
  } catch {
    return [];
  }
};

const createBlobDownload = (filename: string, content: string, type: string) => {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
};

function App() {
  const [isSupported, setIsSupported] = useState(false);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [activeTab, setActiveTab] = useState<TabKey>("voice");
  const [status, setStatus] = useState("Ready");

  const [authMode, setAuthMode] = useState<"signin" | "login">("signin");
  const [nameInput, setNameInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [loggedUser, setLoggedUser] = useState("");

  const [language, setLanguage] = useState("hi-IN");
  const [selectedVoiceURI, setSelectedVoiceURI] = useState("");
  const [profileName, setProfileName] = useState("My Studio Voice");
  const [uploadedSampleName, setUploadedSampleName] = useState("");
  const [pitch, setPitch] = useState(1);
  const [rate, setRate] = useState(1);
  const [volume, setVolume] = useState(1);
  const [profiles, setProfiles] = useState<VoiceProfile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState("");

  const [speechText, setSpeechText] = useState("नमस्ते! Google-style clean music voice studio में आपका स्वागत है।");
  const [songStyle, setSongStyle] = useState<SongStyle>("Bollywood");
  const [mood, setMood] = useState<Mood>("Motivational");
  const [era, setEra] = useState<Era>("Modern");
  const [tempo, setTempo] = useState(106);
  const [remixLevel, setRemixLevel] = useState(40);
  const [autoBeat, setAutoBeat] = useState(true);
  const [beatIntensity, setBeatIntensity] = useState(70);
  const [topicPrompt, setTopicPrompt] = useState("Rise up and shine");
  const [lyrics, setLyrics] = useState("दिल से गाओ\nWe rise and glow");
  const [instrumentPack, setInstrumentPack] = useState<string[]>(["Tabla", "Bass", "Pads"]);

  const audioContextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    const session = localStorage.getItem(SESSION_KEY);
    if (session) setLoggedUser(session);
  }, []);

  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) {
      setStatus("Speech synthesis is not supported in this browser.");
      return;
    }

    setIsSupported(true);
    const syncVoices = () => setAvailableVoices(synth.getVoices());
    syncVoices();
    synth.onvoiceschanged = syncVoices;

    return () => {
      synth.cancel();
      synth.onvoiceschanged = null;
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  const filteredVoices = useMemo(
    () =>
      availableVoices.filter(
        (voice) =>
          voice.lang.toLowerCase() === language.toLowerCase() ||
          voice.lang.toLowerCase().startsWith(language.split("-")[0].toLowerCase())
      ),
    [availableVoices, language]
  );

  useEffect(() => {
    if (!filteredVoices.length) {
      setSelectedVoiceURI("");
      return;
    }
    setSelectedVoiceURI(filteredVoices[0].voiceURI);
  }, [filteredVoices]);

  const activeProfile = profiles.find((profile) => profile.id === activeProfileId);
  const currentKnowledge = SONG_KNOWLEDGE.find((entry) => entry.style === songStyle);

  const speak = (content: string, localRate?: number) => {
    if (!content.trim()) {
      setStatus("Please enter text first.");
      return;
    }
    const synth = window.speechSynthesis;
    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(content);
    utterance.lang = activeProfile?.language ?? language;
    utterance.pitch = activeProfile?.pitch ?? pitch;
    utterance.rate = localRate ?? activeProfile?.rate ?? rate;
    utterance.volume = activeProfile?.volume ?? volume;

    const selectedVoice = availableVoices.find(
      (voice) => voice.voiceURI === (activeProfile?.voiceURI ?? selectedVoiceURI)
    );
    if (selectedVoice) utterance.voice = selectedVoice;

    utterance.onstart = () => setStatus("Speaking voice output...");
    utterance.onend = () => setStatus("Speech completed.");
    utterance.onerror = () => setStatus("Speech failed. Please change voice/controls.");

    synth.speak(utterance);
  };

  const runBeatPreview = async () => {
    try {
      const context = audioContextRef.current ?? new AudioContext();
      audioContextRef.current = context;
      if (context.state === "suspended") {
        await context.resume();
      }

      const now = context.currentTime;
      const beatSec = 60 / tempo;
      const bars = 2;
      const totalSteps = bars * 8;

      for (let step = 0; step < totalSteps; step += 1) {
        const time = now + step * (beatSec / 2);
        const kickOn = step % 4 === 0;
        const snareOn = step % 8 === 4;
        const hatOn = step % 2 === 1;

        if (kickOn) {
          const osc = context.createOscillator();
          const gain = context.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(120, time);
          osc.frequency.exponentialRampToValueAtTime(42, time + 0.12);
          gain.gain.setValueAtTime(0.001, time);
          gain.gain.exponentialRampToValueAtTime(beatIntensity / 100, time + 0.01);
          gain.gain.exponentialRampToValueAtTime(0.001, time + 0.13);
          osc.connect(gain).connect(context.destination);
          osc.start(time);
          osc.stop(time + 0.15);
        }

        if (snareOn) {
          const osc = context.createOscillator();
          const gain = context.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(250, time);
          gain.gain.setValueAtTime(0.001, time);
          gain.gain.exponentialRampToValueAtTime((beatIntensity / 100) * 0.45, time + 0.01);
          gain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);
          osc.connect(gain).connect(context.destination);
          osc.start(time);
          osc.stop(time + 0.12);
        }

        if (hatOn) {
          const osc = context.createOscillator();
          const gain = context.createGain();
          osc.type = "square";
          osc.frequency.setValueAtTime(2200, time);
          gain.gain.setValueAtTime(0.001, time);
          gain.gain.exponentialRampToValueAtTime((beatIntensity / 100) * 0.14, time + 0.003);
          gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
          osc.connect(gain).connect(context.destination);
          osc.start(time);
          osc.stop(time + 0.05);
        }
      }

      setStatus("Auto beat preview played.");
    } catch {
      setStatus("Beat preview unavailable in this browser.");
    }
  };

  const singSong = async () => {
    if (!lyrics.trim()) {
      setStatus("Please add lyrics.");
      return;
    }
    if (autoBeat) {
      await runBeatPreview();
    }

    const lines = lyrics
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean);
    const melodyShape = [0.92, 1.04, 1.12, 1.05, 0.97, 1.08];

    lines.forEach((line, index) => {
      const melodicRate = (activeProfile?.rate ?? rate) * (songStyle === "Rap" ? 1.12 : 0.9);
      speak(line, melodicRate);
      const syntheticPitch = (activeProfile?.pitch ?? pitch) * melodyShape[index % melodyShape.length];
      setPitch(Math.min(2, Math.max(0.5, syntheticPitch)));
    });

    setStatus("Human voice + music flow rendered in sing mode.");
  };

  const generateLyrics = () => {
    const languageName = INDIAN_LANGUAGES.find((item) => item.code === language)?.label ?? "Indian";
    const moodLine: Record<Mood, string> = {
      Happy: "City lights dance, clap with joy tonight",
      Romantic: "Eyes meet softly, heartbeats write the rhyme",
      Sad: "Rain keeps falling but hope still holds my hand",
      Motivational: "Break the walls, own your sky, never slow down",
      Calm: "Breathe in silence, rivers carry healing sound",
    };

    const lines = [
      `${songStyle} ${era} vibe in ${languageName}`,
      `${topicPrompt}`,
      moodLine[mood],
      `Taal: ${currentKnowledge?.recommendedTaal ?? "4/4"} · Remix ${remixLevel}%`,
      "Hum and heart together, melody becomes power",
    ];

    setLyrics(lines.join("\n"));
    setStatus("Indian song knowledge applied and lyrics generated.");
  };

  const toggleInstrument = (name: string) => {
    setInstrumentPack((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  const saveProfile = () => {
    const newProfile: VoiceProfile = {
      id: uid(),
      name: profileName.trim() || "Custom Voice",
      language,
      pitch,
      rate,
      volume,
      voiceURI: selectedVoiceURI || undefined,
      sampleFileName: uploadedSampleName || undefined,
    };
    setProfiles((prev) => [newProfile, ...prev]);
    setActiveProfileId(newProfile.id);
    setStatus(`Profile saved: ${newProfile.name}`);
  };

  const onUploadSample = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadedSampleName(file.name);
    setStatus(`Reference sample uploaded: ${file.name}`);
  };

  const submitAuth = (event: FormEvent) => {
    event.preventDefault();
    if (!emailInput || !passwordInput || (authMode === "signin" && !nameInput)) {
      setStatus("Fill all required auth fields.");
      return;
    }

    const users = readUsers();
    if (authMode === "signin") {
      if (users.some((user) => user.email === emailInput)) {
        setStatus("Account exists. Please login.");
        return;
      }
      const user: AppUser = {
        name: nameInput.trim() || "User",
        email: emailInput,
        password: passwordInput,
      };
      localStorage.setItem(USERS_KEY, JSON.stringify([user, ...users]));
      localStorage.setItem(SESSION_KEY, user.name);
      setLoggedUser(user.name);
      setStatus(`Welcome ${user.name}`);
      return;
    }

    const user = users.find((entry) => entry.email === emailInput && entry.password === passwordInput);
    if (!user) {
      setStatus("Invalid credentials.");
      return;
    }
    localStorage.setItem(SESSION_KEY, user.name);
    setLoggedUser(user.name);
    setStatus(`Logged in as ${user.name}`);
  };

  const logout = () => {
    localStorage.removeItem(SESSION_KEY);
    setLoggedUser("");
    setStatus("Logged out.");
  };

  const downloadLyrics = () => {
    createBlobDownload("lyrics.txt", lyrics, "text/plain;charset=utf-8");
    setStatus("Lyrics downloaded.");
  };

  const downloadProject = () => {
    const payload = {
      language,
      songStyle,
      mood,
      era,
      tempo,
      remixLevel,
      autoBeat,
      beatIntensity,
      instruments: instrumentPack,
      lyrics,
      profile: activeProfile ?? null,
    };
    createBlobDownload("music-project.json", JSON.stringify(payload, null, 2), "application/json");
    setStatus("Project JSON downloaded.");
  };

  if (!loggedUser) {
    return (
      <main className="auth-shell">
        <section className="card auth-card">
          <h1>Music Voice Studio</h1>
          <p className="sub">Clean white UI, built for every device.</p>
          <div className="segmented">
            <button className={authMode === "signin" ? "active" : ""} onClick={() => setAuthMode("signin")}>Sign in</button>
            <button className={authMode === "login" ? "active" : ""} onClick={() => setAuthMode("login")}>Login</button>
          </div>
          <form className="stack" onSubmit={submitAuth}>
            {authMode === "signin" && (
              <label>
                Name
                <input value={nameInput} onChange={(e) => setNameInput(e.target.value)} placeholder="Your name" />
              </label>
            )}
            <label>
              Email
              <input type="email" value={emailInput} onChange={(e) => setEmailInput(e.target.value)} placeholder="you@email.com" />
            </label>
            <label>
              Password
              <input type="password" value={passwordInput} onChange={(e) => setPasswordInput(e.target.value)} placeholder="••••••••" />
            </label>
            <button type="submit">{authMode === "signin" ? "Create account" : "Login"}</button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <header className="card topbar">
        <div>
          <h1>Music Voice Studio</h1>
          <p className="sub">Hello {loggedUser} · production-ready workflow</p>
        </div>
        <button onClick={logout}>Logout</button>
      </header>

      {!isSupported && <p className="warn">Speech synthesis is not available in this browser.</p>}

      <nav className="card segmented">
        <button className={activeTab === "voice" ? "active" : ""} onClick={() => setActiveTab("voice")}>Voice</button>
        <button className={activeTab === "speak" ? "active" : ""} onClick={() => setActiveTab("speak")}>Speak</button>
        <button className={activeTab === "studio" ? "active" : ""} onClick={() => setActiveTab("studio")}>Studio AI</button>
      </nav>

      {activeTab === "voice" && (
        <section className="card stack">
          <h2>Human Voice Setup</h2>
          <label>Profile name<input value={profileName} onChange={(e) => setProfileName(e.target.value)} /></label>
          <label>Upload custom voice sample<input type="file" accept="audio/*" onChange={onUploadSample} /></label>
          <label>
            Language
            <select value={language} onChange={(e) => setLanguage(e.target.value)}>
              {INDIAN_LANGUAGES.map((item) => (
                <option key={item.code} value={item.code}>{item.label} ({item.code})</option>
              ))}
            </select>
          </label>
          <label>
            Engine voice
            <select value={selectedVoiceURI} onChange={(e) => setSelectedVoiceURI(e.target.value)}>
              {filteredVoices.map((voice) => (
                <option key={voice.voiceURI} value={voice.voiceURI}>{voice.name} ({voice.lang})</option>
              ))}
            </select>
          </label>
          <label>Pitch {pitch.toFixed(2)}<input type="range" min="0.5" max="2" step="0.01" value={pitch} onChange={(e) => setPitch(Number(e.target.value))} /></label>
          <label>Rate {rate.toFixed(2)}<input type="range" min="0.5" max="1.5" step="0.01" value={rate} onChange={(e) => setRate(Number(e.target.value))} /></label>
          <label>Volume {volume.toFixed(2)}<input type="range" min="0" max="1" step="0.01" value={volume} onChange={(e) => setVolume(Number(e.target.value))} /></label>
          <button onClick={saveProfile}>Save voice profile</button>
          <div className="chips">
            {profiles.map((profile) => (
              <button key={profile.id} className={profile.id === activeProfileId ? "chip active" : "chip"} onClick={() => setActiveProfileId(profile.id)}>
                {profile.name} · {profile.language}
              </button>
            ))}
          </div>
        </section>
      )}

      {activeTab === "speak" && (
        <section className="card stack">
          <h2>Text to Speech</h2>
          <label>Text<input value={speechText} onChange={(e) => setSpeechText(e.target.value)} /></label>
          <div className="actions">
            <button onClick={() => speak(speechText)}>Speak</button>
            <button onClick={() => window.speechSynthesis.pause()}>Pause</button>
            <button onClick={() => window.speechSynthesis.resume()}>Resume</button>
            <button onClick={() => { window.speechSynthesis.cancel(); setStatus("Stopped"); }}>Stop</button>
          </div>
          <button onClick={downloadProject}>Download voice setup</button>
        </section>
      )}

      {activeTab === "studio" && (
        <section className="card stack">
          <h2>Indian Song Production Studio</h2>
          <label>
            Song style
            <select value={songStyle} onChange={(e) => setSongStyle(e.target.value as SongStyle)}>
              <option>Bollywood</option>
              <option>Classical Fusion</option>
              <option>Devotional</option>
              <option>Indie Pop</option>
              <option>Folk</option>
              <option>Rap</option>
            </select>
          </label>
          <label>
            Mood
            <select value={mood} onChange={(e) => setMood(e.target.value as Mood)}>
              <option>Happy</option>
              <option>Romantic</option>
              <option>Sad</option>
              <option>Motivational</option>
              <option>Calm</option>
            </select>
          </label>
          <label>
            Era
            <select value={era} onChange={(e) => setEra(e.target.value as Era)}>
              <option>90s</option>
              <option>2000s</option>
              <option>Modern</option>
              <option>Retro</option>
            </select>
          </label>

          <div className="insight">
            <strong>Indian song knowledge:</strong>
            <p>{currentKnowledge?.insight}</p>
            <small>
              Taal: {currentKnowledge?.recommendedTaal} · Scale: {currentKnowledge?.scaleHint}
            </small>
          </div>

          <label>Prompt<input value={topicPrompt} onChange={(e) => setTopicPrompt(e.target.value)} /></label>
          <label>Tempo: {tempo} BPM<input type="range" min="70" max="160" step="1" value={tempo} onChange={(e) => setTempo(Number(e.target.value))} /></label>
          <label>Remix level: {remixLevel}%<input type="range" min="0" max="100" step="1" value={remixLevel} onChange={(e) => setRemixLevel(Number(e.target.value))} /></label>
          <label>Beat intensity: {beatIntensity}%<input type="range" min="20" max="100" step="1" value={beatIntensity} onChange={(e) => setBeatIntensity(Number(e.target.value))} /></label>

          <label className="inline"><input type="checkbox" checked={autoBeat} onChange={(e) => setAutoBeat(e.target.checked)} /> Enable automatic beat generation</label>

          <div>
            <strong>Instrument samples pack</strong>
            <div className="chips">
              {(currentKnowledge?.instruments ?? ["Tabla", "Bass", "Pad"]).map((item) => (
                <button key={item} className={instrumentPack.includes(item) ? "chip active" : "chip"} onClick={() => toggleInstrument(item)}>
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="actions">
            <button onClick={generateLyrics}>Auto create lyrics</button>
            <button onClick={runBeatPreview}>Preview beats</button>
            <button onClick={singSong}>Sing with human voice</button>
            <button onClick={downloadLyrics}>Download lyrics</button>
          </div>

          <label>Lyrics<textarea rows={7} value={lyrics} onChange={(e) => setLyrics(e.target.value)} /></label>
          <button onClick={downloadProject}>Download full result (JSON)</button>
        </section>
      )}

      <footer className="card"><strong>Status:</strong> {status}</footer>
    </main>
  );
}

export default App;
