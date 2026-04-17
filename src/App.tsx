import { useEffect, useState, useRef, useCallback } from 'react';
import * as Tone from 'tone';
import { SONG_LIBRARY } from './songs';

// ─── Data & Helpers ────────────────────────────────────────────────────────

const BASE_NOTES_WITH_BLACK = [
  { note: 'C', hasBlack: true, blackNote: 'C#' },
  { note: 'D', hasBlack: true, blackNote: 'D#' },
  { note: 'E', hasBlack: false },
  { note: 'F', hasBlack: true, blackNote: 'F#' },
  { note: 'G', hasBlack: true, blackNote: 'G#' },
  { note: 'A', hasBlack: true, blackNote: 'A#' },
  { note: 'B', hasBlack: false },
];

function buildKeys(startOctave: number) {
  const keys: { note: string; keyLabel: string; hasBlack: boolean; blackNote?: string; blackLabel?: string }[] = [];
  const LOWER_WHITE = ['Z', 'X', 'C', 'V', 'B', 'N', 'M'];
  const LOWER_BLACK = ['S', 'D', '', 'G', 'H', 'J', ''];
  const UPPER_WHITE = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U'];
  const UPPER_BLACK = ['2', '3', '', '5', '6', '7', ''];
  const EXTRA = { note: `C${startOctave + 2}`, keyLabel: 'I', hasBlack: false };

  BASE_NOTES_WITH_BLACK.forEach((base, i) => {
    keys.push({
      note: `${base.note}${startOctave}`,
      keyLabel: LOWER_WHITE[i],
      hasBlack: base.hasBlack,
      blackNote: base.hasBlack ? `${base.blackNote}${startOctave}` : undefined,
      blackLabel: base.hasBlack ? LOWER_BLACK[i] : undefined,
    });
  });
  BASE_NOTES_WITH_BLACK.forEach((base, i) => {
    keys.push({
      note: `${base.note}${startOctave + 1}`,
      keyLabel: UPPER_WHITE[i],
      hasBlack: base.hasBlack,
      blackNote: base.hasBlack ? `${base.blackNote}${startOctave + 1}` : undefined,
      blackLabel: base.hasBlack ? UPPER_BLACK[i] : undefined,
    });
  });
  keys.push(EXTRA);
  return keys;
}

function buildKeyMap(startOctave: number) {
  const map: Record<string, string> = {};
  buildKeys(startOctave).forEach((k) => {
    if (k.keyLabel) map[k.keyLabel.toLowerCase()] = k.note;
    if (k.blackLabel && k.blackNote) map[k.blackLabel.toLowerCase()] = k.blackNote;
  });
  return map;
}

type Waveform = 'sine' | 'square' | 'triangle' | 'sawtooth';
type SkillLevel = 'beginner' | 'intermediate' | 'pro';
type SongKey = keyof typeof SONG_LIBRARY;

function getQwertyFromNote(targetNote: string, startOctave: number) {
  const keys = buildKeys(startOctave);
  for (const k of keys) {
    if (k.note === targetNote) return k.keyLabel;
    if (k.blackNote === targetNote) return k.blackLabel || '';
  }
  return '';
}

// ─── Custom UI Components ──────────────────────────────────────────────────

function CustomSelect({ value, onChange, options, placeholder, disabled, className }: any) {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selected = options.find((o: any) => o.value === value);

  return (
    <div className={`relative flex-1 ${disabled ? 'opacity-50 pointer-events-none' : ''}`} ref={ref}>
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center justify-between cursor-pointer ${className}`}
      >
        <span className="truncate">{selected ? selected.label : placeholder}</span>
        <svg className={`w-3 h-3 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
      </div>
      
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-neutral-950 border border-neutral-700 rounded shadow-xl z-50 max-h-40 overflow-y-auto hide-scrollbar">
          {options.map((option: any) => (
            <div 
              key={option.value}
              onClick={() => { onChange(option.value); setIsOpen(false); }}
              className={`px-2 py-1.5 text-[10px] cursor-pointer transition-colors ${value === option.value ? 'bg-neutral-800 text-white' : 'hover:bg-neutral-800/80 text-neutral-400'}`}
            >
              {option.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function App() {
  const [activeNotes, setActiveNotes] = useState<string[]>([]);
  const [waveform, setWaveform] = useState<Waveform>('triangle');
  const [volume, setVolume] = useState(-5);
  const [octave, setOctave] = useState(4);

  // ADSR & FX
  const [attack, setAttack] = useState(0.01);
  const [decay, setDecay] = useState(0.15);
  const [sustain, setSustain] = useState(0.4);
  const [release, setRelease] = useState(1.2);
  const [filterCutoff, setFilterCutoff] = useState(8000);
  const [filterResonance, setFilterResonance] = useState(1);
  const [reverbWet, setReverbWet] = useState(0.15);
  const [delayWet, setDelayWet] = useState(0);

  // Learning & Demo State
  const [activeSongKey, setActiveSongKey] = useState<SongKey | ''>('');
  const [songProgressIndex, setSongProgressIndex] = useState(0);
  const [skillLevel, setSkillLevel] = useState<SkillLevel>('beginner');
  const [isPlayingDemo, setIsPlayingDemo] = useState(false);
  const [isTargetPressed, setIsTargetPressed] = useState(false); 
  
  // Accuracy State
  const [totalHits, setTotalHits] = useState(0);
  const [correctHits, setCorrectHits] = useState(0);

  // Refs
  const synthRef = useRef<Tone.PolySynth | null>(null);
  const filterRef = useRef<Tone.Filter | null>(null);
  const reverbRef = useRef<Tone.Reverb | null>(null);
  const delayRef = useRef<Tone.FeedbackDelay | null>(null);
  const volRef = useRef<Tone.Volume | null>(null);
  const currentlyPressed = useRef<Set<string>>(new Set());
  const isAudioInit = useRef(false);
  const lcdScrollRef = useRef<HTMLDivElement>(null);
  const stopDemoRef = useRef(false);
  const targetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const PIANO_KEYS = buildKeys(octave);
  const activeSong = activeSongKey ? SONG_LIBRARY[activeSongKey] : null;
  const isSongComplete = activeSong && songProgressIndex >= activeSong.notes.length && !isPlayingDemo;
  const accuracyPercentage = totalHits > 0 ? Math.round((correctHits / totalHits) * 100) : 100;

  // Initialize Audio Graph
  useEffect(() => {
    volRef.current = new Tone.Volume(volume).toDestination();
    reverbRef.current = new Tone.Reverb({ decay: 2.5, wet: reverbWet }).connect(volRef.current);
    delayRef.current = new Tone.FeedbackDelay({ delayTime: 0.25, feedback: 0.3, wet: delayWet }).connect(reverbRef.current);
    filterRef.current = new Tone.Filter({ frequency: filterCutoff, Q: filterResonance, type: 'lowpass' }).connect(delayRef.current);
    synthRef.current = new Tone.PolySynth(Tone.Synth).connect(filterRef.current);
    synthRef.current.set({
      oscillator: { type: waveform },
      envelope: { attack, decay, sustain, release },
    });
    return () => {
      synthRef.current?.dispose(); filterRef.current?.dispose();
      reverbRef.current?.dispose(); delayRef.current?.dispose(); volRef.current?.dispose();
    };
  }, []);

  // Update Parameters
  useEffect(() => { synthRef.current?.set({ oscillator: { type: waveform } }); }, [waveform]);
  useEffect(() => { synthRef.current?.set({ envelope: { attack, decay, sustain, release } }); }, [attack, decay, sustain, release]);
  useEffect(() => { if (filterRef.current) { filterRef.current.frequency.value = filterCutoff; filterRef.current.Q.value = filterResonance; } }, [filterCutoff, filterResonance]);
  useEffect(() => { if (volRef.current) volRef.current.volume.value = volume; }, [volume]);
  useEffect(() => { if (reverbRef.current) reverbRef.current.wet.value = reverbWet; }, [reverbWet]);
  useEffect(() => { if (delayRef.current) delayRef.current.wet.value = delayWet; }, [delayWet]);

  const playNote = useCallback((note: string) => {
    if (!isAudioInit.current) { Tone.start(); isAudioInit.current = true; }
    if (!currentlyPressed.current.has(note) && !isPlayingDemo) {
      currentlyPressed.current.add(note);
      synthRef.current?.triggerAttack(note, Tone.now());
      setActiveNotes([...currentlyPressed.current]);
      
      if (activeSongKey && !isSongComplete) {
        setTotalHits(prev => prev + 1); // Increment total strokes
        const song = SONG_LIBRARY[activeSongKey];
        const targetItem = song.notes[songProgressIndex];
        
        if (targetItem && note === targetItem.note) {
          setCorrectHits(prev => prev + 1); // Increment correct strokes
          setIsTargetPressed(true);
          const msPerBeat = 60000 / song.tempo;
          const requiredDurationMs = targetItem.beats * msPerBeat;
          
          targetTimerRef.current = setTimeout(() => {
            setSongProgressIndex((p) => p + 1);
            setIsTargetPressed(false);
          }, requiredDurationMs * 0.85);
        }
      }
    }
  }, [activeSongKey, songProgressIndex, isPlayingDemo, isSongComplete]);

  const releaseNote = useCallback((note: string) => {
    if (currentlyPressed.current.has(note) && !isPlayingDemo) {
      currentlyPressed.current.delete(note);
      synthRef.current?.triggerRelease(note, Tone.now());
      setActiveNotes([...currentlyPressed.current]);

      if (activeSongKey) {
        const targetItem = SONG_LIBRARY[activeSongKey].notes[songProgressIndex];
        if (targetItem && note === targetItem.note) {
          if (targetTimerRef.current) {
            clearTimeout(targetTimerRef.current);
            targetTimerRef.current = null;
            setIsTargetPressed(false);
          }
        }
      }
    }
  }, [activeSongKey, songProgressIndex, isPlayingDemo]);

  const playDemo = async () => {
    if (!activeSongKey || isPlayingDemo) return;
    if (!isAudioInit.current) { await Tone.start(); isAudioInit.current = true; }

    setIsPlayingDemo(true);
    stopDemoRef.current = false;
    setSongProgressIndex(0);

    const song = SONG_LIBRARY[activeSongKey];
    const msPerBeat = 60000 / song.tempo;

    for (let i = 0; i < song.notes.length; i++) {
      if (stopDemoRef.current) break;

      setSongProgressIndex(i);
      const { note, beats } = song.notes[i];

      synthRef.current?.triggerAttack(note, Tone.now());
      setActiveNotes((prev) => [...new Set([...prev, note])]);
      setIsTargetPressed(true);

      await new Promise(resolve => setTimeout(resolve, beats * msPerBeat));

      synthRef.current?.triggerRelease(note, Tone.now());
      setActiveNotes((prev) => prev.filter((n) => n !== note));
      setIsTargetPressed(false);

      await new Promise(resolve => setTimeout(resolve, 50));
    }

    setIsPlayingDemo(false);
  };

  const stopDemo = () => {
    stopDemoRef.current = true;
    setIsPlayingDemo(false);
    setIsTargetPressed(false);
    setActiveNotes([]);
    synthRef.current?.releaseAll();
    if (targetTimerRef.current) clearTimeout(targetTimerRef.current);
  };

  const resetLearningState = () => {
    setSongProgressIndex(0);
    setTotalHits(0);
    setCorrectHits(0);
  };

  // Keyboard Listeners
  useEffect(() => {
    const map = buildKeyMap(octave);
    const down = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const n = map[e.key.toLowerCase()];
      if (n) playNote(n);
    };
    const up = (e: KeyboardEvent) => {
      const n = map[e.key.toLowerCase()];
      if (n) releaseNote(n);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [octave, playNote, releaseNote]);

  // Auto-scroll LCD
  useEffect(() => {
    if (lcdScrollRef.current) {
      const activeElement = document.getElementById(`song-note-${songProgressIndex}`);
      if (activeElement) {
        activeElement.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    }
  }, [songProgressIndex]);

  // Handle Song Change & Auto-Tweak
  const handleSongChange = (key: SongKey | '') => {
    setActiveSongKey(key);
    resetLearningState();

    if (key && SONG_LIBRARY[key]) {
      const { preset } = SONG_LIBRARY[key];
      setWaveform(preset.waveform);
      setFilterCutoff(preset.filterCutoff);
      setReverbWet(preset.reverbWet);
      setDelayWet(preset.delayWet);
      setOctave(preset.octave);
    } else if (key === "") {
      setWaveform('triangle');
      setFilterCutoff(8000);
      setReverbWet(0.15);
      setDelayWet(0);
      setOctave(4);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center p-4 md:p-8 font-sans selection:bg-amber-500/30">
      <div className="w-full max-w-7xl bg-[#111] rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.8)] border border-neutral-800 flex flex-col overflow-hidden">
        
        <div className="flex items-center justify-between px-6 py-3 bg-gradient-to-r from-neutral-950 via-neutral-900 to-neutral-950 border-b border-neutral-800">
          <div className="flex items-center gap-3">
            <div className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.6)] animate-pulse" />
            <h1 className="text-amber-500 font-bold tracking-[0.2em] uppercase text-sm">IndieKeys</h1>
            <span className="text-neutral-500 text-[10px] tracking-widest uppercase hidden md:block">MK-VI Professional</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border-b border-neutral-800">
          
          <div className="p-6 border-b md:border-b-0 lg:border-r border-neutral-800 flex flex-col gap-4">
            <span className="text-[10px] text-amber-500 font-bold tracking-[0.2em] uppercase">Oscillator</span>
            <div className="flex gap-2">
              {(['sine', 'triangle', 'square', 'sawtooth'] as Waveform[]).map((w) => (
                <button
                  key={w}
                  onClick={() => setWaveform(w)}
                  className={`flex-1 py-2 text-[10px] uppercase tracking-wider rounded transition-all border ${
                    waveform === w 
                      ? 'bg-neutral-800 border-amber-500/50 text-amber-500 shadow-[inset_0_0_10px_rgba(245,158,11,0.1)]' 
                      : 'bg-neutral-900 border-neutral-700 text-neutral-500 hover:bg-neutral-800 hover:text-neutral-300'
                  }`}
                >
                  {w.substring(0, 3)}
                </button>
              ))}
            </div>
            <div className="flex flex-col gap-2 mt-auto">
              <div className="flex justify-between">
                <label className="text-[10px] text-neutral-500 uppercase tracking-widest">Master Vol</label>
                <span className="text-[10px] text-neutral-400 font-mono">{volume}dB</span>
              </div>
              <input type="range" min="-30" max="5" value={volume} onChange={(e) => setVolume(Number(e.target.value))} className="accent-amber-500" />
            </div>
          </div>

          <div className="p-6 border-b lg:border-b-0 lg:border-r border-neutral-800 flex flex-col gap-4">
            <span className="text-[10px] text-purple-400 font-bold tracking-[0.2em] uppercase">Envelope</span>
            <div className="grid grid-cols-2 gap-4 h-full">
              {[
                { label: 'Att', val: attack, min: 0.001, max: 2, set: setAttack },
                { label: 'Dec', val: decay, min: 0.01, max: 2, set: setDecay },
                { label: 'Sus', val: sustain, min: 0, max: 1, set: setSustain },
                { label: 'Rel', val: release, min: 0.01, max: 4, set: setRelease }
              ].map((ctrl) => (
                <div key={ctrl.label} className="flex flex-col gap-1">
                  <div className="flex justify-between">
                    <span className="text-[9px] text-neutral-500 uppercase">{ctrl.label}</span>
                    <span className="text-[9px] text-neutral-400 font-mono">{ctrl.val.toFixed(2)}</span>
                  </div>
                  <input type="range" min={ctrl.min} max={ctrl.max} step="0.01" value={ctrl.val} onChange={(e) => ctrl.set(Number(e.target.value))} className="accent-purple-400 h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer" />
                </div>
              ))}
            </div>
          </div>

          <div className="p-6 border-b md:border-b-0 lg:border-r border-neutral-800 flex flex-col gap-4">
            <span className="text-[10px] text-emerald-400 font-bold tracking-[0.2em] uppercase">Filter & FX</span>
             <div className="grid grid-cols-2 gap-4 h-full">
              {[
                { label: 'Cutoff', val: filterCutoff, min: 80, max: 18000, set: setFilterCutoff, color: 'accent-emerald-400' },
                { label: 'Reso', val: filterResonance, min: 0.1, max: 20, set: setFilterResonance, color: 'accent-emerald-400' },
                { label: 'Reverb', val: reverbWet, min: 0, max: 1, set: setReverbWet, color: 'accent-sky-400' },
                { label: 'Delay', val: delayWet, min: 0, max: 0.8, set: setDelayWet, color: 'accent-sky-400' }
              ].map((ctrl) => (
                <div key={ctrl.label} className="flex flex-col gap-1">
                  <div className="flex justify-between">
                    <span className="text-[9px] text-neutral-500 uppercase">{ctrl.label}</span>
                  </div>
                  <input type="range" min={ctrl.min} max={ctrl.max} step="0.01" value={ctrl.val} onChange={(e) => ctrl.set(Number(e.target.value))} className={`${ctrl.color} h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer`} />
                </div>
              ))}
            </div>
          </div>

          <div className="p-6 flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-3">
                <span className="text-[10px] text-pink-400 font-bold tracking-[0.2em] uppercase">Learning Mode</span>
                {activeSongKey && (
                  <span className={`text-[8px] font-mono px-1.5 py-0.5 rounded border transition-colors ${accuracyPercentage >= 80 ? 'text-emerald-400 border-emerald-900/50 bg-emerald-900/20' : accuracyPercentage >= 50 ? 'text-amber-400 border-amber-900/50 bg-amber-900/20' : 'text-red-400 border-red-900/50 bg-red-900/20'}`}>
                    ACC: {accuracyPercentage}%
                  </span>
                )}
              </div>
              {activeSongKey && (
                <button 
                  onClick={isPlayingDemo ? stopDemo : playDemo}
                  className={`text-[9px] uppercase tracking-widest px-2 py-0.5 rounded border ${isPlayingDemo ? 'border-red-500/50 text-red-400 bg-red-900/20' : 'border-pink-500/50 text-pink-400 bg-pink-900/20'}`}
                >
                  {isPlayingDemo ? 'Stop Demo' : 'Play Demo'}
                </button>
              )}
            </div>
            
            <div className="bg-[#0a1510] border border-[#1a3a25] rounded shadow-[inset_0_0_15px_rgba(0,0,0,0.8)] h-16 flex items-center p-2 overflow-hidden relative">
              {activeSong ? (
                isSongComplete ? (
                  <div className="w-full flex items-center justify-between px-2">
                    <span className="text-emerald-400 font-mono text-sm animate-pulse tracking-widest">SONG COMPLETE</span>
                    <button onClick={resetLearningState} className="text-xs bg-emerald-900/50 hover:bg-emerald-800 text-emerald-300 px-3 py-1 rounded border border-emerald-700/50 transition-colors uppercase tracking-widest">Retry</button>
                  </div>
                ) : (
                  <div ref={lcdScrollRef} className="flex gap-4 overflow-x-auto hide-scrollbar w-full px-2 scroll-smooth">
                    {activeSong.notes.map((item, idx) => {
                      const isPast = idx < songProgressIndex;
                      const isCur = idx === songProgressIndex;
                      let display = skillLevel === 'beginner' ? getQwertyFromNote(item.note, octave) : skillLevel === 'intermediate' ? item.note : item.lyric;
                      if (!display || display === "-") display = item.note;
                      
                      const msPerBeat = 60000 / activeSong.tempo;
                      const fillDurationMs = item.beats * msPerBeat;
                      
                      return (
                        <div id={`song-note-${idx}`} key={idx} className="flex flex-col items-center justify-center shrink-0 transition-all duration-300 min-w-[2.5rem]">
                          <span className={`font-mono font-bold text-lg leading-none ${isPast ? 'text-emerald-900' : isCur ? 'text-emerald-400 scale-125 drop-shadow-[0_0_8px_rgba(52,211,153,0.8)]' : 'text-emerald-700/60'}`}>
                            {display}
                          </span>
                          <span className={`text-[8px] uppercase tracking-widest mt-1 ${isCur ? 'text-emerald-300' : 'text-emerald-900'}`}>{item.lyric}</span>
                          
                          <div className={`relative h-[3px] mt-1 rounded-full overflow-hidden ${isCur ? 'bg-emerald-950 border border-emerald-900/50' : isPast ? 'bg-emerald-900' : 'bg-emerald-900/30'}`} style={{ width: `${item.beats * 1.5}rem` }}>
                            {isCur && (
                              <div 
                                className="absolute top-0 left-0 h-full bg-emerald-400 shadow-[0_0_8px_#34d399]" 
                                style={{ 
                                  width: isTargetPressed ? '100%' : '0%',
                                  transition: isTargetPressed ? `width ${fillDurationMs * 0.85}ms linear` : 'width 0.1s ease-out'
                                }} 
                              />
                            )}
                            {isPast && <div className="absolute top-0 left-0 h-full w-full bg-emerald-700" />}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )
              ) : (
                <div className="w-full text-center text-emerald-900 font-mono tracking-[0.3em] text-xs">AWAITING INPUT</div>
              )}
            </div>

            <div className="flex gap-2">
              <CustomSelect 
                disabled={isPlayingDemo}
                value={activeSongKey}
                onChange={handleSongChange}
                placeholder="Free Play"
                className="bg-neutral-900 border border-neutral-700 text-pink-400/80 text-[10px] rounded px-2 py-1.5"
                options={[
                  { value: "", label: "Free Play" },
                  ...Object.entries(SONG_LIBRARY).map(([k, v]) => ({ value: k, label: v.title }))
                ]}
              />
              <CustomSelect 
                disabled={isPlayingDemo}
                value={skillLevel}
                onChange={setSkillLevel}
                placeholder="Beginner"
                className="bg-neutral-900 border border-neutral-700 text-neutral-400 text-[10px] rounded px-2 py-1.5"
                options={[
                  { value: "beginner", label: "Beginner" },
                  { value: "intermediate", label: "Intermediate" },
                  { value: "pro", label: "Pro" }
                ]}
              />
            </div>
          </div>

        </div>

        <div className="bg-[#151515] px-6 py-2 border-b border-neutral-900 flex justify-between items-center shadow-inner">
          <div className="flex items-center gap-4">
            <span className="text-[10px] text-neutral-500 uppercase tracking-widest">Octave Shift</span>
            <div className="flex gap-1 bg-neutral-900 rounded p-1 border border-neutral-800">
              <button disabled={isPlayingDemo} onClick={() => setOctave(o => Math.max(1, o - 1))} className="w-6 h-6 flex items-center justify-center text-neutral-400 hover:text-white bg-neutral-800 hover:bg-neutral-700 rounded text-xs font-bold transition-colors disabled:opacity-50">−</button>
              <span className="w-6 h-6 flex items-center justify-center text-amber-500 font-mono font-bold text-xs">{octave}</span>
              <button disabled={isPlayingDemo} onClick={() => setOctave(o => Math.min(6, o + 1))} className="w-6 h-6 flex items-center justify-center text-neutral-400 hover:text-white bg-neutral-800 hover:bg-neutral-700 rounded text-xs font-bold transition-colors disabled:opacity-50">+</button>
            </div>
          </div>
          <span className="text-[10px] text-neutral-600 tracking-widest hidden sm:block">QWERTY / TOUCH / MIDI</span>
        </div>

        <div className="relative w-full h-64 md:h-80 bg-neutral-900 border-t-8 border-neutral-950 overflow-hidden flex shadow-inner overflow-x-auto hide-scrollbar">
          
          <div className="flex flex-1 min-w-max pb-2 pt-1 px-1">
            {PIANO_KEYS.map((keyData) => {
              const isWhiteActive = activeNotes.includes(keyData.note);
              const isBlackActive = !!keyData.blackNote && activeNotes.includes(keyData.blackNote);
              const targetNote = activeSong && !isSongComplete && !isPlayingDemo ? activeSong.notes[songProgressIndex]?.note : null;
              const isWhiteTarget = targetNote === keyData.note && skillLevel !== 'pro';
              const isBlackTarget = targetNote === keyData.blackNote && skillLevel !== 'pro';

              const whiteLabel = skillLevel === 'intermediate' ? keyData.note : keyData.keyLabel;
              const blackLabel = skillLevel === 'intermediate' ? keyData.blackNote : keyData.blackLabel;

              return (
                <div key={keyData.note} className="relative flex-1 min-w-[3.5rem] md:min-w-[4rem] flex flex-col mx-[1px]">
                  
                  <button
                    onMouseDown={() => playNote(keyData.note)}
                    onMouseUp={() => releaseNote(keyData.note)}
                    onMouseLeave={() => releaseNote(keyData.note)}
                    onTouchStart={(e) => { e.preventDefault(); playNote(keyData.note); }}
                    onTouchEnd={(e) => { e.preventDefault(); releaseNote(keyData.note); }}
                    className={`absolute inset-0 w-full h-full rounded-b-md flex flex-col justify-end pb-4 items-center transition-all duration-75 outline-none select-none origin-top border border-neutral-300 border-t-0
                      ${isWhiteActive ? 'bg-gradient-to-b from-neutral-300 to-neutral-400 scale-y-[0.98] shadow-inner' : 
                        isWhiteTarget ? 'bg-gradient-to-b from-white to-emerald-100 shadow-[inset_0_-10px_20px_rgba(52,211,153,0.4)]' : 
                        'bg-gradient-to-b from-white to-neutral-100 shadow-[0_4px_6px_rgba(0,0,0,0.3)] hover:bg-neutral-50'}
                    `}
                  >
                    <span className={`text-[10px] font-bold transition-opacity ${skillLevel === 'pro' ? 'opacity-0' : 'opacity-100'} ${isWhiteActive ? 'text-neutral-600' : 'text-neutral-400'}`}>
                      {whiteLabel}
                    </span>
                  </button>

                  {keyData.hasBlack && keyData.blackNote && (
                    <button
                      onMouseDown={(e) => { e.stopPropagation(); playNote(keyData.blackNote!); }}
                      onMouseUp={(e) => { e.stopPropagation(); releaseNote(keyData.blackNote!); }}
                      onMouseLeave={(e) => { e.stopPropagation(); releaseNote(keyData.blackNote!); }}
                      onTouchStart={(e) => { e.preventDefault(); e.stopPropagation(); playNote(keyData.blackNote!); }}
                      onTouchEnd={(e) => { e.preventDefault(); e.stopPropagation(); releaseNote(keyData.blackNote!); }}
                      className={`absolute right-0 translate-x-1/2 w-[65%] h-[65%] z-10 rounded-b-md flex flex-col justify-end pb-3 items-center transition-all duration-75 outline-none select-none origin-top border border-neutral-950 border-t-0
                        ${isBlackActive ? 'bg-gradient-to-b from-neutral-700 to-neutral-800 scale-y-[0.97] shadow-inner' : 
                          isBlackTarget ? 'bg-gradient-to-b from-neutral-800 to-emerald-900 shadow-[0_0_15px_rgba(52,211,153,0.5)]' : 
                          'bg-gradient-to-b from-neutral-800 to-neutral-900 shadow-[2px_4px_8px_rgba(0,0,0,0.6)] hover:bg-neutral-800'}
                      `}
                    >
                      <span className={`text-[9px] font-bold transition-opacity ${skillLevel === 'pro' ? 'opacity-0' : 'opacity-100'} ${isBlackActive ? 'text-neutral-400' : 'text-neutral-500'}`}>
                        {blackLabel}
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

      </div>
      
      <style>{`
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}