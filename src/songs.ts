// src/songs.ts

export interface SongNote {
  note: string;
  lyric: string;
  beats: number;
}

export interface SongPreset {
  waveform: 'sine' | 'square' | 'triangle' | 'sawtooth';
  filterCutoff: number;
  reverbWet: number;
  delayWet: number;
  octave: number;
}

export interface Song {
  title: string;
  tempo: number;
  notes: SongNote[];
  preset: SongPreset;
}

export const SONG_LIBRARY: Record<string, Song> = {
  interstellar: {
    title: 'Interstellar (Cornfield Chase)',
    tempo: 160, // Faster tempo for that hypnotic pulse
    preset: {
      waveform: 'triangle', // Soft, bell-like tone
      filterCutoff: 12000,
      reverbWet: 0.85, // Maximum space atmosphere
      delayWet: 0.30,
      octave: 4, // Keeps all notes (E4 through E5) perfectly in view!
    },
    notes: [
      // The Build Up
      { note: 'A4', lyric: '', beats: 1 }, { note: 'E5', lyric: '', beats: 1 },
      { note: 'A4', lyric: '', beats: 1 }, { note: 'E5', lyric: '', beats: 1 },
      
      { note: 'B4', lyric: '', beats: 1 }, { note: 'E5', lyric: '', beats: 1 },
      { note: 'B4', lyric: '', beats: 1 }, { note: 'E5', lyric: '', beats: 1 },
      
      { note: 'C5', lyric: '', beats: 1 }, { note: 'E5', lyric: '', beats: 1 },
      { note: 'C5', lyric: '', beats: 1 }, { note: 'E5', lyric: '', beats: 1 },
      
      { note: 'D5', lyric: '', beats: 1 }, { note: 'E5', lyric: '', beats: 1 },
      { note: 'D5', lyric: '', beats: 1 }, { note: 'E5', lyric: '', beats: 1 },

      // The Deep Drop! 
      { note: 'E4', lyric: '', beats: 1 }, { note: 'E5', lyric: '', beats: 1 },
      { note: 'E4', lyric: '', beats: 1 }, { note: 'E5', lyric: '', beats: 1 },
      
      { note: 'F4', lyric: '', beats: 1 }, { note: 'E5', lyric: '', beats: 1 },
      { note: 'F4', lyric: '', beats: 1 }, { note: 'E5', lyric: '', beats: 1 },
      
      { note: 'G4', lyric: '', beats: 1 }, { note: 'E5', lyric: '', beats: 1 },
      { note: 'G4', lyric: '', beats: 1 }, { note: 'E5', lyric: '', beats: 1 },
      
      // Resolution
      { note: 'A4', lyric: '', beats: 1 }, { note: 'E5', lyric: '', beats: 1 },
      { note: 'A4', lyric: '', beats: 1 }, { note: 'E5', lyric: '', beats: 4 }, // Hold the last note!
    ]
  },
  strangerThings: {
    title: 'Stranger Things Theme',
    tempo: 160,
    preset: {
      waveform: 'sawtooth',
      filterCutoff: 1800, // Gritty, dark 80s analog pulse
      reverbWet: 0.30,
      delayWet: 0.45,
      octave: 4,
    },
    notes: [
      { note: 'C4', lyric: '', beats: 1 }, { note: 'E4', lyric: '', beats: 1 },
      { note: 'G4', lyric: '', beats: 1 }, { note: 'B4', lyric: '', beats: 1 },
      { note: 'C5', lyric: '', beats: 1 }, { note: 'B4', lyric: '', beats: 1 },
      { note: 'G4', lyric: '', beats: 1 }, { note: 'E4', lyric: '', beats: 1 },
      { note: 'C4', lyric: '', beats: 1 }, { note: 'E4', lyric: '', beats: 1 },
      { note: 'G4', lyric: '', beats: 1 }, { note: 'B4', lyric: '', beats: 1 },
      { note: 'C5', lyric: '', beats: 1 }, { note: 'B4', lyric: '', beats: 1 },
      { note: 'G4', lyric: '', beats: 1 }, { note: 'E4', lyric: '', beats: 1 },
    ]
  },
  happyBirthday: {
    title: 'Happy Birthday',
    tempo: 120,
    preset: {
      waveform: 'triangle', // Soft, flute-like piano tone
      filterCutoff: 6000, 
      reverbWet: 0.15, // Subtle room reverb
      delayWet: 0.05,
      octave: 4,
    },
    notes: [
      { note: 'G4', lyric: 'Hap', beats: 0.75 }, { note: 'G4', lyric: 'py', beats: 0.25 }, { note: 'A4', lyric: 'Birth', beats: 1 },
      { note: 'G4', lyric: 'day', beats: 1 }, { note: 'C5', lyric: 'to', beats: 1 }, { note: 'B4', lyric: 'You', beats: 2 },
      { note: 'G4', lyric: 'Hap', beats: 0.75 }, { note: 'G4', lyric: 'py', beats: 0.25 }, { note: 'A4', lyric: 'Birth', beats: 1 },
      { note: 'G4', lyric: 'day', beats: 1 }, { note: 'D5', lyric: 'to', beats: 1 }, { note: 'C5', lyric: 'You', beats: 2 },
      { note: 'G4', lyric: 'Hap', beats: 0.75 }, { note: 'G4', lyric: 'py', beats: 0.25 }, { note: 'G5', lyric: 'Birth', beats: 1 },
      { note: 'E5', lyric: 'day', beats: 1 }, { note: 'C5', lyric: 'Dear', beats: 1 }, { note: 'B4', lyric: 'Name', beats: 1 },
      { note: 'A4', lyric: '', beats: 2 }, { note: 'F5', lyric: 'Hap', beats: 0.75 }, { note: 'F5', lyric: 'py', beats: 0.25 },
      { note: 'E5', lyric: 'Birth', beats: 1 }, { note: 'C5', lyric: 'day', beats: 1 }, { note: 'D5', lyric: 'to', beats: 1 },
      { note: 'C5', lyric: 'You', beats: 2 },
    ]
  },
  twinkleTwinkle: {
    title: 'Twinkle Twinkle',
    tempo: 100,
    preset: {
      waveform: 'triangle', // Pure and sweet tone
      filterCutoff: 8000, 
      reverbWet: 0.20,
      delayWet: 0.00,
      octave: 4,
    },
    notes: [
      { note: 'C4', lyric: 'Twin', beats: 1 }, { note: 'C4', lyric: 'kle', beats: 1 }, { note: 'G4', lyric: 'Twin', beats: 1 },
      { note: 'G4', lyric: 'kle', beats: 1 }, { note: 'A4', lyric: 'Lit', beats: 1 }, { note: 'A4', lyric: 'tle', beats: 1 },
      { note: 'G4', lyric: 'Star', beats: 2 },
      { note: 'F4', lyric: 'How', beats: 1 }, { note: 'F4', lyric: 'I', beats: 1 }, { note: 'E4', lyric: 'won', beats: 1 },
      { note: 'E4', lyric: 'der', beats: 1 }, { note: 'D4', lyric: 'what', beats: 1 }, { note: 'D4', lyric: 'you', beats: 1 },
      { note: 'C4', lyric: 'are', beats: 2 },
    ]
  }
};