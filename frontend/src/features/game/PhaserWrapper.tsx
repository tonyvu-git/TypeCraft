import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Phaser from 'phaser';
import DarkCaveScene from './scenes/DarkCaveScene';
import LayeredMiningScene from './scenes/LayeredMiningScene';
import CraftingSurvivalScene from './scenes/CraftingSurvivalScene';
import BuilderScene from './scenes/BuilderScene';
import EnchantingTableScene from './scenes/EnchantingTableScene';
import KeystrokeDynamics from './KeystrokeDynamics';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { updateStats, endSession } from './gameSlice';
import { updateUserProgress } from '../auth/authSlice';
import VirtualKeyboard from '../../shared/components/VirtualKeyboard';
import { apiService } from '../../shared/api/apiService';

import LootOverlay from './components/LootOverlay';
import AiCoachBubble from './components/AiCoachBubble';
import InputMethodCheck from './components/InputMethodCheck';
import { isInputMethodInterference } from './inputMethodGuard';

interface GameStats {
  wpm: number;
  accuracy: number;
  score: number;
  combo: number;
}

const PhaserWrapper: React.FC = () => {
  const location = useLocation();
  const requestedMode = new URLSearchParams(location.search).get('mode') || '0';
  const isEnglishLesson = requestedMode !== '4';
  const gameRef = useRef<Phaser.Game | null>(null);
  const imePausedSceneKeys = useRef<string[]>([]);
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const aiCoachMessage = useAppSelector((state) => state.game.aiCoachMessage);
  const isMuted = useAppSelector((state) => state.game.isMuted);
  const [stats, setStats] = useState<GameStats>({ wpm: 0, accuracy: 100, score: 0, combo: 0 });
  const [currentKey, setCurrentKey] = useState<string>('A');
  const [inputMethodCheckPassed, setInputMethodCheckPassed] = useState(!isEnglishLesson);
  const [showInputMethodWarning, setShowInputMethodWarning] = useState(false);
  
  // Edge AI: shared KeystrokeDynamics instance
  const keystrokeDynamicsRef = useRef<KeystrokeDynamics>(new KeystrokeDynamics());
  const batchIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const currentSessionId = useRef<string | null>(null);
  const currentLessonId = useRef<string | null>(null);
  
  // Animation States
  const [showOverlay, setShowOverlay] = useState(false);
  const [animScore, setAnimScore] = useState(0);
  const [animXp, setAnimXp] = useState(0);
  const [animLoot, setAnimLoot] = useState<Record<string, number>>({});
  const [targetLoot, setTargetLoot] = useState<Record<string, number>>({});
  const [targetXp, setTargetXp] = useState(0);
  const [animationStarted, setAnimationStarted] = useState(false);

  useEffect(() => {
    if (!showOverlay) {
      setAnimationStarted(false);
      return;
    }
    const timeout = setTimeout(() => setAnimationStarted(true), 2000);
    
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setShowOverlay(false);
        // Tell Phaser scene to restart after loot overlay is dismissed
        if (gameRef.current) {
          gameRef.current.events.emit('restart_scene');
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(timeout);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showOverlay]);

  useEffect(() => {
    if (!showOverlay || !animationStarted) return;
    
    let isDone = animScore === 0 && animXp === targetXp;
    for (const k in targetLoot) {
      if ((animLoot[k] || 0) < targetLoot[k]) {
        isDone = false;
        break;
      }
    }
    
    if (isDone) return;
    
    const timeout = setTimeout(() => {
      setAnimScore(prev => Math.max(0, prev - Math.ceil(prev * 0.15)));
      setAnimXp(prev => Math.min(targetXp, prev + Math.ceil((targetXp - prev) * 0.15)));
      setAnimLoot(prev => {
        const next = { ...prev };
        let changed = false;
        for (const k in targetLoot) {
          if ((next[k] || 0) < targetLoot[k]) {
            if (Math.random() > 0.5) {
              next[k] = (next[k] || 0) + 1;
              changed = true;
            }
          }
        }
        return changed ? next : prev;
      });
    }, 50);
    
    return () => clearTimeout(timeout);
  }, [showOverlay, animationStarted, animScore, animXp, animLoot, targetLoot, targetXp]);

  useEffect(() => {
    if (!inputMethodCheckPassed) return;

    let handleKeyUp: ((event: KeyboardEvent) => void) | undefined;
    let handleEnglishInput: ((event: KeyboardEvent) => void) | undefined;
    let handleCompositionStart: ((event: CompositionEvent) => void) | undefined;

    if (!gameRef.current) {
      const searchParams = new URLSearchParams(location.search);
      const mode = searchParams.get('mode') || '0';
      const lessonId = searchParams.get('lessonId');

      const config: Phaser.Types.Core.GameConfig = {
        type: Phaser.AUTO,
        width: 800,
        height: 240,
        parent: 'phaser-container',
        scene: [
          { key: 'BootScene', create: function() {} },
          DarkCaveScene, LayeredMiningScene, CraftingSurvivalScene, BuilderScene, EnchantingTableScene
        ],
        backgroundColor: '#000000',
        pixelArt: true,
        scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_HORIZONTALLY },
      };

      const game = new Phaser.Game(config);
      gameRef.current = game;

      // Handle backend session creation and load lesson data before starting the scene
      apiService.getLessons().then((lessons) => {
        let targetLesson;
        if (lessonId) {
          targetLesson = lessons.find(l => l.lessonId === lessonId);
        } else {
          targetLesson = lessons.find(l => l.gameMode.toString() === mode);
        }
        
        if (targetLesson) {
          if (targetLesson.contentData) {
            try {
              game.registry.set('lessonData', JSON.parse(targetLesson.contentData));
            } catch (e) {
              console.error("Failed to parse lesson contentData", e);
            }
          }
          
          if (mode === '4') {
            game.scene.start('EnchantingTableScene');
          } else if (mode === '3') {
            game.scene.start('BuilderScene');
          } else if (mode === '2') {
            game.scene.start('CraftingSurvivalScene');
          } else if (mode === '1') {
            game.scene.start('LayeredMiningScene');
          } else {
            game.scene.start('DarkCaveScene');
          }

          apiService.startSession(targetLesson.lessonId).then((res) => {
            currentSessionId.current = res.sessionId;
            currentLessonId.current = targetLesson.lessonId;
          }).catch(console.error);
        }
      });


      game.events.on('stats_update', (s: GameStats) => {
        setStats(s);
        dispatch(updateStats({ wpm: s.wpm, accuracy: s.accuracy }));
      });

      game.events.on('target_changed', (key: string) => {
        setCurrentKey(key);
      });

      // --- Edge AI: Share KeystrokeDynamics with Phaser scenes ---
      // Scenes can access this via: this.game.registry.get('keystrokeDynamics')
      game.registry.set('keystrokeDynamics', keystrokeDynamicsRef.current);

      // --- Edge AI: Window-level keyup listener ---
      // Phaser only captures keydown; we need keyup for hold time calculation
      handleKeyUp = (e: KeyboardEvent) => {
        if (e.key.length === 1 || e.key === ' ') {
          keystrokeDynamicsRef.current.recordKeyUp(e.key);
        }
      };
      window.addEventListener('keyup', handleKeyUp);

      const blockInputForIme = () => {
        if (!isEnglishLesson || game.registry.get('inputMethodWarningActive')) return;

        game.registry.set('inputMethodWarningActive', true);
        if (game.input.keyboard) game.input.keyboard.enabled = false;

        imePausedSceneKeys.current = game.scene.getScenes(true)
          .filter(scene => !scene.scene.isPaused())
          .map(scene => scene.scene.key);
        imePausedSceneKeys.current.forEach(key => game.scene.pause(key));
        setShowInputMethodWarning(true);
      };

      handleEnglishInput = (event: KeyboardEvent) => {
        if (!isInputMethodInterference(event)) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        blockInputForIme();
      };

      handleCompositionStart = (event: CompositionEvent) => {
        event.preventDefault();
        event.stopImmediatePropagation();
        blockInputForIme();
      };

      if (isEnglishLesson) {
        window.addEventListener('keydown', handleEnglishInput, true);
        window.addEventListener('compositionstart', handleCompositionStart, true);
      }

      // --- Edge AI: Batch send every 5 seconds ---
      const startBatchInterval = () => {
        if (batchIntervalRef.current) {
          clearInterval(batchIntervalRef.current);
        }
        batchIntervalRef.current = setInterval(async () => {
          const kd = keystrokeDynamicsRef.current;
          const events = kd.flush();
          if (events.length < 10 || !currentSessionId.current || !user) return;

          const result = await apiService.analyzeKeystrokes(
            currentSessionId.current,
            user.userId,
            events,
          );

          if (result && result.is_pecking) {
            kd.addEdgePeckingWarning();
            // Emit pecking warning event to active Phaser scene
            game.events.emit('pecking_warning', {
              confidence: result.confidence,
              message: result.warning_message,
            });
          }
        }, 5000);
      };
      
      startBatchInterval();

      // Listen for scene restart to begin a new session
      game.events.on('restart_scene', () => {
        if (currentLessonId.current) {
          apiService.startSession(currentLessonId.current).then((res) => {
            currentSessionId.current = res.sessionId;
            startBatchInterval();
          }).catch(console.error);
        }
      });



      // Listen for level completion to end session
      game.events.on('level_complete', async (data: { wpm: number, accuracy: number, score: number, maxCombo: number, peckingWarnings: number, keyFrequencies?: Record<string, number>, telexAnalytics?: Record<string, any> }) => {
        // Stop batch interval when level completes
        if (batchIntervalRef.current) {
          clearInterval(batchIntervalRef.current);
          batchIntervalRef.current = null;
        }

        const kd = keystrokeDynamicsRef.current;
        const { wpm, accuracy, score, keyFrequencies, peckingWarnings } = data;
        
        // Combine Edge AI warnings with Local Scene warnings
        const totalPeckingWarnings = kd.peckingWarnings + (peckingWarnings || 0);
        // Use scene key frequencies if global one is empty
        const finalKeyFrequencies = Object.keys(kd.keyFrequencies).length > 0 ? kd.keyFrequencies : (keyFrequencies || {});
        
        // Helper to show overlay (used on success AND failure)
        const showLootOverlay = (loot: Record<string, number>, xpGained: number) => {
          setTargetLoot(loot);
          setTargetXp(xpGained);
          setAnimScore(score || 0);
          setAnimXp(0);
          const initLoot: Record<string, number> = {};
          Object.keys(loot).forEach(k => initLoot[k] = 0);
          setAnimLoot(initLoot);
          setAnimationStarted(false);
          setShowOverlay(true);
        };

        if (currentSessionId.current) {
          try {
            // Send final batch of keystrokes to analysis immediately before ending session
            const finalEvents = kd.flush();
            if (finalEvents.length > 0 && user) {
              await apiService.analyzeKeystrokes(currentSessionId.current, user.userId, finalEvents).catch(console.error);
            }

            const res = await apiService.endSession(currentSessionId.current, wpm, accuracy, totalPeckingWarnings, score || 0, finalKeyFrequencies, kd.rhythmScore, data.telexAnalytics);
            
            // Reset global edge AI state for the next session
            kd.reset();
            
            showLootOverlay(res.loot || {}, res.xpGained);
            
            // Update HUD immediately
            dispatch(updateUserProgress({ 
              totalXP: res.newTotalXP, 
              currentLevel: res.newLevel,
              goldBalance: res.newGoldBalance,
            }));
            
            dispatch(endSession({
              xpGained: res.xpGained,
              aiCoachMessage: res.aiCoachMessage || ''
            }));
            
            // Mark session as successfully ended so it isn't cancelled on unmount
            currentSessionId.current = null;
          } catch (e) {
            console.error("Failed to end session:", e);
            // Fallback: still show overlay so user can restart
            kd.reset();
            showLootOverlay({}, 0);
            dispatch(endSession({
              xpGained: 0,
              aiCoachMessage: 'Có lỗi khi lưu kết quả. Hãy thử lại nhé!'
            }));
          }
        } else {
          // No session ID — still show overlay so user isn't stuck
          console.warn("No session ID, showing fallback overlay");
          kd.reset();
          showLootOverlay({}, 0);
          dispatch(endSession({
            xpGained: 0,
            aiCoachMessage: ''
          }));
        }
      });
    }

    return () => {
      // Cleanup Edge AI resources
      if (batchIntervalRef.current) {
        clearInterval(batchIntervalRef.current);
        batchIntervalRef.current = null;
      }
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }

      if (handleKeyUp) window.removeEventListener('keyup', handleKeyUp);
      if (isEnglishLesson && handleEnglishInput && handleCompositionStart) {
        window.removeEventListener('keydown', handleEnglishInput, true);
        window.removeEventListener('compositionstart', handleCompositionStart, true);
      }
      
      // Cancel abandoned session if component unmounts before ending it
      if (currentSessionId.current) {
        apiService.cancelSession(currentSessionId.current).catch(console.error);
        currentSessionId.current = null;
      }
    };
  }, [dispatch, inputMethodCheckPassed]);

  const resumeAfterInputMethodCheck = () => {
    const game = gameRef.current;
    if (game) {
      imePausedSceneKeys.current.forEach(key => {
        if (game.scene.isPaused(key)) game.scene.resume(key);
      });
      imePausedSceneKeys.current = [];
      if (game.input.keyboard) game.input.keyboard.enabled = true;
      game.registry.set('inputMethodWarningActive', false);
    }
    setShowInputMethodWarning(false);
  };

  // Sync mute state
  useEffect(() => {
    if (gameRef.current) {
      gameRef.current.sound.mute = isMuted;
    }
  }, [isMuted]);

  if (!inputMethodCheckPassed) {
    return <InputMethodCheck onPassed={() => setInputMethodCheckPassed(true)} />;
  }

  return (
    <div className="game-layout">
      {/* Top Row: Canvas + HUD side-by-side */}
      <div className="game-main-row">
        {/* Game Canvas */}
        <div id="phaser-container" className="game-canvas-wrap"></div>

        {/* HUD column on the right */}
        <div className="game-hud-col">
          <div className="hud-item">
            <span className="hud-lbl">WPM</span>
            <span className="hud-val">{stats.wpm}</span>
          </div>
          <div className="hud-item">
            <span className="hud-lbl">Accuracy</span>
            <span className="hud-val">{stats.accuracy}%</span>
          </div>
          <div className="hud-item">
            <span className="hud-lbl">Score</span>
            <span className="hud-val" style={{ color: '#ffd700' }}>{stats.score}</span>
          </div>
          <div className="hud-item">
            <span className="hud-lbl">Combo</span>
            <span className="hud-val" style={{ color: stats.combo >= 5 ? '#ff6600' : '#aaa' }}>
              {stats.combo >= 3 ? `🔥${stats.combo}x` : stats.combo > 0 ? `${stats.combo}x` : '-'}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Row: Virtual Keyboard (full size) */}
      <VirtualKeyboard activeKey={currentKey} showFingers={true} skinId={user?.activeSkinId} />

      {/* Loot Drop Overlay */}
      {showOverlay && (
        <LootOverlay 
          score={animScore} 
          xpGained={animXp} 
          loot={animLoot} 
          targetLoot={targetLoot} 
          user={user} 
        />
      )}

      {/* AI Coach (Steve) Speech Bubble */}
      {showOverlay && aiCoachMessage && animationStarted && (
        <AiCoachBubble message={aiCoachMessage} />
      )}

      {showInputMethodWarning && (
        <InputMethodCheck runtimeWarning onPassed={resumeAfterInputMethodCheck} />
      )}
    </div>
  );
};

export default PhaserWrapper;
