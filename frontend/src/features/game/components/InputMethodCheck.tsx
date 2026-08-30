import React, { useEffect, useRef, useState } from 'react';
import { evaluateEnglishInputProbe, type InputProbeStatus } from '../inputMethodGuard';

interface InputMethodCheckProps {
  onPassed: () => void;
  runtimeWarning?: boolean;
}

const STATUS_COPY: Record<InputProbeStatus, string> = {
  idle: 'Gõ thử hai chữ d liên tiếp.',
  checking: 'Thêm một chữ d nữa.',
  passed: 'Bộ gõ đang ở chế độ tiếng Anh.',
  blocked: 'Phát hiện bộ gõ tiếng Việt hoặc ký tự không phù hợp.',
};

const InputMethodCheck: React.FC<InputMethodCheckProps> = ({ onPassed, runtimeWarning = false }) => {
  const [probe, setProbe] = useState('');
  const [status, setStatus] = useState<InputProbeStatus>('idle');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const resetProbe = () => {
    setProbe('');
    setStatus('idle');
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextValue = event.target.value.slice(0, 2);
    setProbe(nextValue);
    setStatus(evaluateEnglishInputProbe(nextValue));
  };

  const handleCompositionStart = () => {
    setStatus('blocked');
  };

  return (
    <div className={runtimeWarning ? 'input-method-overlay' : 'input-method-gate'}>
      <section
        className="input-method-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="input-method-title"
      >
        <div className="input-method-kicker">ENGLISH LESSON</div>
        <h1 id="input-method-title">
          {runtimeWarning ? 'Bộ gõ tiếng Việt đang hoạt động' : 'Kiểm tra bộ gõ trước khi bắt đầu'}
        </h1>
        <p className="input-method-message">
          Chuyển UniKey/EVKey sang <strong>English</strong> hoặc tắt bộ gõ tiếng Việt để
          tránh trường hợp <code>dd</code> bị đổi thành <code>đ</code>.
        </p>

        <label className="input-method-label" htmlFor="english-input-probe">
          Kiểm tra nhanh
        </label>
        <input
          ref={inputRef}
          id="english-input-probe"
          className={`input-method-probe input-method-probe-${status}`}
          value={probe}
          onChange={handleChange}
          onCompositionStart={handleCompositionStart}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && status === 'passed') onPassed();
          }}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          inputMode="text"
          maxLength={2}
          placeholder="dd"
          aria-describedby="input-method-status"
        />

        <div
          id="input-method-status"
          className={`input-method-status input-method-status-${status}`}
          aria-live="polite"
        >
          <span className="input-method-status-mark" aria-hidden="true">
            {status === 'passed' ? 'OK' : status === 'blocked' ? '!' : '··'}
          </span>
          {STATUS_COPY[status]}
        </div>

        <div className="input-method-actions">
          <button type="button" className="btn-pixel" onClick={resetProbe}>
            Thử lại
          </button>
          <button
            type="button"
            className="btn-pixel primary"
            disabled={status !== 'passed'}
            onClick={onPassed}
          >
            {runtimeWarning ? 'Tiếp tục' : 'Bắt đầu'}
          </button>
        </div>
      </section>
    </div>
  );
};

export default InputMethodCheck;
