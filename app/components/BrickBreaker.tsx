"use client";

import React, { useEffect, useRef, useState } from "react";
import { Heart, Pause, Play, RotateCcw, Power, Home } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import confetti from "canvas-confetti";

interface BrickBreakerProps {
  username: string;
  onQuit: () => void;
}

type GameState = "STARTING" | "PLAYING" | "PAUSED" | "GAMEOVER" | "VICTORY";

const COLORS = [
  "#ffc299", // 연한 주황
  "#ffff99", // 연한 노랑
  "#99ccff", // 연한 파랑
  "#99ff99", // 연한 녹색
  "#cc99ff", // 연한 보라
];
const LIGHT_RED = "#ff9999";

export default function BrickBreaker({ username, onQuit }: BrickBreakerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // UI States
  const [gameState, setGameState] = useState<GameState>("STARTING");
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [countdownText, setCountdownText] = useState("3");
  const [timeFormatted, setTimeFormatted] = useState("00:00");
  const [topScores, setTopScores] = useState<{rank?: number, name: string, time: string}[]>([]);
  const isSaving = useRef(false);

  const bgmRef = useRef<HTMLAudioElement | null>(null);

  // Engine state to prevent stale closures
  const engine = useRef({
    state: "STARTING" as GameState,
    score: 0,
    lives: 3,
    redBricksBroken: 0,
    elapsedTime: 0,
  });

  const syncState = (updates: Partial<typeof engine.current>) => {
    engine.current = { ...engine.current, ...updates };
    
    if (updates.state !== undefined) {
      setGameState(updates.state as GameState);
      
      if (updates.state === "STARTING") {
        isSaving.current = false;
        setTopScores([]);
      }

      // 게임 미션 완료 시 폭죽 효과 및 리더보드 통신
      if (updates.state === "VICTORY" && !isSaving.current) {
        isSaving.current = true;
        confetti({
          particleCount: 150,
          spread: 80,
          origin: { y: 0.6 },
          colors: [LIGHT_RED, '#ffc299', '#ffff99', '#99ccff', '#cc99ff']
        });

        // 리더보드 데이터 저장
        const finishTimeMs = engine.current.elapsedTime;
        const totalSec = Math.floor(finishTimeMs / 1000);
        const mins = Math.floor(totalSec / 60).toString().padStart(2, "0");
        const secs = (totalSec % 60).toString().padStart(2, "0");
        const computedTimeFormatted = `${mins}:${secs}`;
        
        fetch("/api/leaderboard", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: username, formattedTime: "'" + computedTimeFormatted, finishTimeMs })
        })
        .then(() => fetch("/api/leaderboard"))
        .then(res => res.json())
        .then(data => {
          if (data && data.top3) setTopScores(data.top3);
        })
        .catch(err => console.error("Leaderboard Error:", err));
      }
    }
    
    if (updates.score !== undefined) setScore(updates.score);
    if (updates.lives !== undefined) setLives(updates.lives);
  };

  const playHitSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(600, audioCtx.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(1000, audioCtx.currentTime + 0.1);
      gainNode.gain.setValueAtTime(0.2, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.1);
    } catch (e) {
      // Audio disabled
    }
  };

  useEffect(() => {
    bgmRef.current = new Audio("/Hyper_Speed_Run.mp3");
    bgmRef.current.loop = true;
    bgmRef.current.volume = 0.15; // 배경음악 사운드 크기 조절
    
    return () => {
      bgmRef.current?.pause();
    };
  }, []);

  useEffect(() => {
    if (gameState === "PLAYING") {
      bgmRef.current?.play().catch(() => console.log("BGM play prevented by browser policy"));
    } else {
      bgmRef.current?.pause();
    }
  }, [gameState]);

  // Main Game Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = 800;
    canvas.height = 600;

    let animationId: number;
    let rightPressed = false;
    let leftPressed = false;
    let lastTime = performance.now();
    let currentSeconds = Math.floor(engine.current.elapsedTime / 1000);

    const keyDownHandler = (e: KeyboardEvent) => {
      if (e.key === "Right" || e.key === "ArrowRight") rightPressed = true;
      else if (e.key === "Left" || e.key === "ArrowLeft") leftPressed = true;
    };
    const keyUpHandler = (e: KeyboardEvent) => {
      if (e.key === "Right" || e.key === "ArrowRight") rightPressed = false;
      else if (e.key === "Left" || e.key === "ArrowLeft") leftPressed = false;
    };

    const mouseMoveHandler = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const relativeX = (e.clientX - rect.left) * scaleX;
      if (relativeX > 0 && relativeX < canvas.width) {
        paddleX = relativeX - 120 / 2; // PADDLE_WIDTH is 120
      }
    };

    const touchMoveHandler = (e: TouchEvent) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const relativeX = (e.touches[0].clientX - rect.left) * scaleX;
      if (relativeX > 0 && relativeX < canvas.width) {
        paddleX = relativeX - 120 / 2;
      }
    };

    window.addEventListener("keydown", keyDownHandler);
    window.addEventListener("keyup", keyUpHandler);
    canvas.addEventListener("mousemove", mouseMoveHandler);
    canvas.addEventListener("touchmove", touchMoveHandler, { passive: false });

    // Initial Objects Setup
    const PADDLE_WIDTH = 120;
    const PADDLE_HEIGHT = 15;
    const BALL_RADIUS = 8;
    const paddleSpeed = 8;
    
    let ballX = canvas.width / 2;
    let ballY = canvas.height - 60;
    let dx = 4.5;
    let dy = -4.5;
    let paddleX = (canvas.width - PADDLE_WIDTH) / 2;

    const ROWS = 5;
    const COLS = 8;
    const BRICK_PADDING = 12;
    const BRICK_OFFSET_TOP = 80;
    const BRICK_OFFSET_LEFT = 40;
    const brickWidth = (canvas.width - BRICK_OFFSET_LEFT * 2 - BRICK_PADDING * (COLS - 1)) / COLS;
    const brickHeight = 25;

    // Build Bricks Array with 30% Light Red (연한 빨강)
    const bricks: any[][] = [];
    let redCount = 0;
    for (let c = 0; c < COLS; c++) {
      bricks[c] = [];
      for (let r = 0; r < ROWS; r++) {
        const isRed = Math.random() < 0.3; // 30% 확률
        const color = isRed ? LIGHT_RED : COLORS[Math.floor(Math.random() * COLORS.length)];
        if (isRed) redCount++;
        bricks[c][r] = { x: 0, y: 0, status: 1, color, isRed };
      }
    }
    
    // 강제로 3개의 연한 빨간 블록 보장 (클리어 조건)
    if (redCount < 3) {
      let needed = 3 - redCount;
      while(needed > 0) {
        const c = Math.floor(Math.random() * COLS);
        const r = Math.floor(Math.random() * ROWS);
        if (!bricks[c][r].isRed) {
          bricks[c][r].isRed = true;
          bricks[c][r].color = LIGHT_RED;
          needed--;
        }
      }
    }

    const collisionDetection = () => {
      for (let c = 0; c < COLS; c++) {
        for (let r = 0; r < ROWS; r++) {
          const b = bricks[c][r];
          if (b.status === 1) {
            if (
              ballX + BALL_RADIUS > b.x &&
              ballX - BALL_RADIUS < b.x + brickWidth &&
              ballY + BALL_RADIUS > b.y &&
              ballY - BALL_RADIUS < b.y + brickHeight
            ) {
              dy = -dy;
              b.status = 0;
              playHitSound();
              
              const newScore = engine.current.score + 10;
              let newRedBroken = engine.current.redBricksBroken;
              
              if (b.isRed) {
                newRedBroken++;
              }

              syncState({ score: newScore, redBricksBroken: newRedBroken });

              // 연한 빨강색 블록을 3개 제거하면 승리
              if (newRedBroken >= 3) {
                syncState({ state: "VICTORY" });
              }
            }
          }
        }
      }
    };

    const drawBall = () => {
      ctx.beginPath();
      ctx.arc(ballX, ballY, BALL_RADIUS, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.shadowBlur = 10;
      ctx.shadowColor = "#ffffff";
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.closePath();
    };

    const drawPaddle = () => {
      ctx.beginPath();
      ctx.roundRect(paddleX, canvas.height - PADDLE_HEIGHT - 20, PADDLE_WIDTH, PADDLE_HEIGHT, 8);
      ctx.fillStyle = "#99ccff"; // Glow Paddle
      ctx.fill();
      ctx.shadowBlur = 20;
      ctx.shadowColor = "#99ccff";
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.closePath();
    };

    const drawBricks = () => {
      for (let c = 0; c < COLS; c++) {
        for (let r = 0; r < ROWS; r++) {
          if (bricks[c][r].status === 1) {
            const brickX = c * (brickWidth + BRICK_PADDING) + BRICK_OFFSET_LEFT;
            const brickY = r * (brickHeight + BRICK_PADDING) + BRICK_OFFSET_TOP;
            bricks[c][r].x = brickX;
            bricks[c][r].y = brickY;
            
            ctx.beginPath();
            ctx.roundRect(brickX, brickY, brickWidth, brickHeight, 6);
            ctx.fillStyle = bricks[c][r].color;
            ctx.fill();
            
            // 약간의 유리 질감 이펙트 추가
            ctx.fillStyle = "rgba(255,255,255,0.2)";
            ctx.fillRect(brickX, brickY, brickWidth, 5);
            ctx.closePath();
          }
        }
      }
    };

    const drawLevelBadge = () => {
      ctx.beginPath();
      ctx.roundRect(BRICK_OFFSET_LEFT, 25, 80, 25, 20);
      ctx.strokeStyle = "rgba(255,255,255,0.2)";
      ctx.stroke();
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.fill();
      
      ctx.fillStyle = LIGHT_RED;
      ctx.beginPath();
      ctx.arc(BRICK_OFFSET_LEFT + 15, 37.5, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "white";
      ctx.font = "12px sans-serif";
      ctx.fillText("LEVEL 1", BRICK_OFFSET_LEFT + 28, 42);
      ctx.closePath();
    };

    const draw = () => {
      const now = performance.now();
      const dt = now - lastTime;
      lastTime = now;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      drawLevelBadge();
      drawBricks();
      drawPaddle();

      const currentState = engine.current.state;

      // 시간 측정 로직
      if (currentState === "PLAYING") {
        engine.current.elapsedTime += dt;
        const newSeconds = Math.floor(engine.current.elapsedTime / 1000);
        
        // 1초가 지날 때마다 시간 포맷 변경 (과도한 렌더링 방지)
        if (newSeconds !== currentSeconds) {
          currentSeconds = newSeconds;
          const mins = Math.floor(newSeconds / 60).toString().padStart(2, "0");
          const secs = (newSeconds % 60).toString().padStart(2, "0");
          setTimeFormatted(`${mins}:${secs}`);
        }
      }

      if (currentState === "PLAYING") {
        drawBall();
        collisionDetection();

        // Wall collisions
        if (ballX + dx > canvas.width - BALL_RADIUS || ballX + dx < BALL_RADIUS) dx = -dx;
        if (ballY + dy < BALL_RADIUS) dy = -dy;
        else if (ballY + dy > canvas.height - BALL_RADIUS - 20) {
          // Paddle collision
          if (ballX > paddleX - BALL_RADIUS && ballX < paddleX + PADDLE_WIDTH + BALL_RADIUS) {
            dy = -Math.abs(dy); // 무조건 위로 튕기기
            const hitPoint = ballX - (paddleX + PADDLE_WIDTH / 2);
            dx = hitPoint * 0.15; // 패들에 맞은 위치에 따라 각도 변경
            playHitSound();
          } else if (ballY + dy > canvas.height - BALL_RADIUS) {
            // Drop out
            const newLives = engine.current.lives - 1;
            syncState({ lives: newLives });
            
            if (newLives <= 0) {
              syncState({ state: "GAMEOVER" });
            } else {
              // Reset Ball and Paddle
              ballX = canvas.width / 2;
              ballY = canvas.height - 60;
              dx = 4.5;
              dy = -4.5;
              paddleX = (canvas.width - PADDLE_WIDTH) / 2;
            }
          }
        }

        ballX += dx;
        ballY += dy;

        // Move paddle via keyboard
        if (rightPressed && paddleX < canvas.width - PADDLE_WIDTH) {
          paddleX += paddleSpeed;
        } else if (leftPressed && paddleX > 0) {
          paddleX -= paddleSpeed;
        }
        
        // Clamp paddle
        if (paddleX < 0) paddleX = 0;
        else if (paddleX > canvas.width - PADDLE_WIDTH) paddleX = canvas.width - PADDLE_WIDTH;
        
      } else if (currentState === "PAUSED") {
        drawBall();
        // 그려만 두고 멈춰있음
      } else if (currentState === "STARTING") {
        drawBall();
      }

      if (currentState !== "GAMEOVER" && currentState !== "VICTORY") {
        animationId = requestAnimationFrame(draw);
      }
    };

    // Countdown Logic
    if (engine.current.state === "STARTING") {
      let count = 3;
      setCountdownText(count.toString());
      setTimeFormatted("00:00");
      
      const timer = setInterval(() => {
        count--;
        if (count > 0) {
          setCountdownText(count.toString());
        } else if (count === 0) {
          setCountdownText("START!");
        } else {
          clearInterval(timer);
          syncState({ state: "PLAYING" });
          lastTime = performance.now(); // 타이머 시작!
        }
      }, 1000);
      draw();
      
      return () => {
        clearInterval(timer);
        cancelAnimationFrame(animationId);
        window.removeEventListener("keydown", keyDownHandler);
        window.removeEventListener("keyup", keyUpHandler);
        canvas.removeEventListener("mousemove", mouseMoveHandler);
        canvas.removeEventListener("touchmove", touchMoveHandler);
      };
    } else {
      draw();
    }

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("keydown", keyDownHandler);
      window.removeEventListener("keyup", keyUpHandler);
      canvas.removeEventListener("mousemove", mouseMoveHandler);
      canvas.removeEventListener("touchmove", touchMoveHandler);
    };
  }, [gameState === "STARTING"]); // Restart engine loop only on completely new START

  const togglePause = () => {
    if (gameState === "PLAYING") syncState({ state: "PAUSED" });
    else if (gameState === "PAUSED") syncState({ state: "PLAYING" });
  };

  const quitGameGracefully = () => {
    bgmRef.current?.pause();
    window.close();
    // 만약 브라우저 보안 때문에 창닫기가 막힌 경우 알림 처리
    alert("게임을 종료했습니다. 탭을 닫아주세요.");
  };

  return (
    <div className="min-h-screen bg-[#121212] flex flex-col font-mono text-white">
      {/* Header Bar */}
      <header className="flex flex-col md:flex-row items-center justify-between px-4 md:px-8 py-4 border-b border-white/10 bg-black/40 gap-4">
        <div className="w-full md:w-1/4 flex flex-row md:flex-col justify-between md:justify-center items-center md:items-start">
          <span className="text-xl font-bold italic tracking-widest text-[#ff99cc] drop-shadow-[0_0_8px_rgba(255,153,204,0.6)]">
            BRICK_BREAKER
          </span>
          <span className="text-[10px] md:text-xs text-neutral-500 font-sans tracking-widest uppercase mt-1">
            Player: {username}
          </span>
        </div>
        
        <div className="w-full md:flex-1 flex justify-center items-center gap-8 md:gap-16">
          <div className="flex flex-col items-center">
            <span className="text-[10px] text-neutral-400 tracking-[0.2em] mb-1">TIME</span>
            <span className="text-2xl md:text-3xl font-black tracking-widest text-cyan-400 drop-shadow-[0_0_10px_rgba(34,211,238,0.5)]">
              {timeFormatted}
            </span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[10px] text-neutral-400 tracking-[0.2em] mb-1">SCORE</span>
            <span className="text-3xl md:text-4xl font-black tracking-widest text-[#ff9999] drop-shadow-[0_0_10px_rgba(255,153,153,0.5)]">
              {score}
            </span>
          </div>
        </div>

        <div className="w-full md:w-1/4 flex justify-between md:justify-end items-center gap-4">
          <div className="flex items-center md:flex-col md:items-center gap-2 md:gap-0 mr-0 md:mr-2">
             <span className="text-[10px] text-neutral-400 tracking-[0.2em] md:mb-2">LIVES</span>
             <div className="flex gap-1 md:gap-2">
                {[...Array(3)].map((_, i) => (
                  <Heart 
                    key={i} 
                    size={18} 
                    fill={i < lives ? "#ff99cc" : "transparent"} 
                    className={i < lives ? "text-[#ff99cc]" : "text-neutral-700"}
                  />
                ))}
             </div>
          </div>
          
          {/* Action Buttons */}
          <div className="flex gap-2 bg-white/5 p-1.5 rounded-full border border-white/10">
            <button 
              onClick={togglePause} 
              title="일시정지 / 계속하기"
              className="w-10 h-10 rounded-full bg-transparent hover:bg-white/20 flex items-center justify-center transition"
            >
              {gameState === "PAUSED" ? <Play size={18} className="text-green-400" /> : <Pause size={18} />}
            </button>
            <button 
              onClick={onQuit} 
              title="다시 시작 (이름 작성)"
              className="w-10 h-10 rounded-full bg-transparent hover:bg-white/20 flex items-center justify-center transition text-blue-400"
            >
              <RotateCcw size={18} />
            </button>
            <button 
              onClick={quitGameGracefully} 
              title="게임 종료"
              className="w-10 h-10 rounded-full bg-transparent hover:bg-red-500/20 flex items-center justify-center transition text-red-400"
            >
              <Power size={18} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Game Area */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 md:p-6 w-full mx-auto relative overflow-hidden">
        <div className="relative border border-white/10 rounded-2xl overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.5)] bg-[#1a1a1a] w-full max-w-4xl aspect-[4/3] flex items-center justify-center touch-none">
          <canvas ref={canvasRef} className="block w-full h-full object-contain" />

          {/* Overlays */}
          <AnimatePresence>
            {gameState === "STARTING" && (
              <motion.div 
                key="starting"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.2 }}
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
              >
                <div className="text-7xl font-black italic tracking-widest text-white drop-shadow-[0_0_20px_rgba(255,255,255,0.8)]">
                  {countdownText}
                </div>
              </motion.div>
            )}

            {gameState === "GAMEOVER" && (
              <motion.div 
                key="gameover"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 backdrop-blur-xl border-4 border-red-500/30 p-4"
              >
                <div className="absolute top-0 left-0 w-full h-1 bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.8)]" />
                <h2 className="text-5xl md:text-7xl font-black text-red-500 mb-2 tracking-[0.2em] drop-shadow-[0_0_20px_rgba(239,68,68,0.6)] uppercase text-center leading-tight">
                  Game Over
                </h2>
                <p className="text-white text-xl font-bold mb-10 tracking-widest opacity-80">MISSION FAILED</p>
                
                <div className="flex flex-col gap-4 w-full max-w-[240px]">
                  <motion.button 
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      isSaving.current = false;
                      syncState({ state: "STARTING", score: 0, lives: 3, redBricksBroken: 0, elapsedTime: 0 });
                    }} 
                    className="flex items-center justify-center gap-3 bg-red-600 hover:bg-red-500 text-white py-4 rounded-xl font-black text-lg transition-all shadow-[0_0_20px_rgba(220,38,38,0.3)]"
                  >
                    <RotateCcw size={22} />
                    다시 시작
                  </motion.button>
                  
                  <motion.button 
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={onQuit} 
                    className="flex items-center justify-center gap-3 bg-white/10 hover:bg-white/20 text-white py-4 rounded-xl font-black text-lg transition-all border border-white/20"
                  >
                    <Home size={22} />
                    첫 화면으로
                  </motion.button>
                </div>
              </motion.div>
            )}

            {gameState === "VICTORY" && (
              <motion.div 
                key="victory"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#1a0a0a]/90 backdrop-blur-md border-t-8 border-[#ff9999] overflow-y-auto py-10"
              >
                <motion.h2 
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                  className="text-4xl md:text-6xl font-black text-[#ff9999] mb-4 tracking-widest drop-shadow-[0_0_20px_rgba(255,153,153,0.8)]"
                >
                  MISSION CLEAR!
                </motion.h2>
                <p className="text-white text-sm md:text-lg mb-6 font-sans text-center px-4">연한 빨간색 블럭 3개를 모두 파괴했습니다!</p>
                
                <div className="bg-black/50 px-4 md:px-8 py-4 md:py-5 rounded-2xl mb-4 flex gap-6 md:gap-12 border border-white/5">
                  <div className="flex flex-col items-center">
                    <div className="text-xs md:text-sm text-neutral-400 mb-1 tracking-widest">CLEAR TIME</div>
                    <div className="text-3xl md:text-5xl font-black text-cyan-400">{timeFormatted}</div>
                  </div>
                  <div className="w-[1px] bg-white/10" />
                  <div className="flex flex-col items-center">
                    <div className="text-xs md:text-sm text-neutral-400 mb-1 tracking-widest">FINAL SCORE</div>
                    <div className="text-3xl md:text-5xl font-black text-white">{score}</div>
                  </div>
                </div>

                {topScores.length > 0 && (
                  <div className="mb-6 w-full max-w-sm px-4">
                    <h3 className="text-base md:text-lg font-bold text-center text-cyan-400 mb-2 tracking-widest uppercase">
                      Top 3 Fastest Players
                    </h3>
                    <div className="flex flex-col gap-2">
                      {topScores.map((s, idx) => (
                        <div key={idx} className="flex justify-between items-center bg-white/5 border border-white/10 px-4 py-3 rounded-xl text-sm md:text-base">
                          <span className="font-bold text-[#ff99cc] whitespace-nowrap">{s.rank || idx + 1}위</span>
                          <span className="font-bold text-white max-w-[100px] md:max-w-[120px] truncate mx-2">{s.name}</span>
                          <span className="text-cyan-400 font-mono tracking-widest">{String(s.time).replace(/'/g, "")}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex flex-col md:flex-row gap-3 md:gap-4 px-4 w-full max-w-xs md:max-w-none">
                  <button onClick={onQuit} className="w-full flex items-center justify-center gap-2 bg-[#ff9999]/20 hover:bg-[#ff9999]/30 text-[#ff9999] px-6 py-3 rounded-lg font-bold transition text-sm md:text-base">
                    <RotateCcw size={18} />
                    새 이름으로 시작
                  </button>
                  <button onClick={quitGameGracefully} className="w-full flex items-center justify-center gap-2 bg-red-500/20 text-red-500 hover:bg-red-500/30 px-6 py-3 rounded-lg font-bold transition text-sm md:text-base">
                    <Power size={18} />
                    완전 종료
                  </button>
                </div>
              </motion.div>
            )}

            {gameState === "PAUSED" && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                <div className="text-4xl font-black tracking-widest text-white tracking-[0.5em]">
                  PAUSED
                </div>
              </div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
