import { useState, useEffect, type FormEvent } from 'react';
import {
  ShieldCheck,
  RefreshCw,
  Lock,
  AlertTriangle,
  CheckCircle2,
  ArrowLeft,
  Package,
  TrendingUp,
  Mail,
} from 'lucide-react';
import {
  LuxuryBlueBackground,
  LoginAbstractArtwork,
  BrandGeometricMark,
} from '../components/AbstractArt';
import { api, setToken } from '../services/api';
import type { User } from '../types';

export interface StoredUser extends User {
  password?: string;
}

interface AuthPageProps {
  onLoginSuccess: (user: User) => void;
}

export default function AuthPage({ onLoginSuccess }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'recover'>('login');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [captchaId, setCaptchaId] = useState('');
  const [captchaSvg, setCaptchaSvg] = useState('');
  const [captchaInput, setCaptchaInput] = useState('');
  const [lockSeconds, setLockSeconds] = useState<number>(0);

  const [recoveryStep, setRecoveryStep] = useState<1 | 2>(1);
  const [tokenInput, setTokenInput] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [simulatedToken, setSimulatedToken] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const fetchCaptcha = async () => {
    try {
      const data = await api.getCaptcha();
      setCaptchaId(data.captchaId);
      setCaptchaSvg(data.captchaSvg);
      setCaptchaInput('');
    } catch {
      setCaptchaSvg('');
      setError(
        'No se pudo conectar con el servidor backend (verifica que esté encendido en el puerto 3000).'
      );
    }
  };

  useEffect(() => {
    if (mode === 'login') {
      fetchCaptcha();
    }
  }, [mode]);

  useEffect(() => {
    if (lockSeconds <= 0) return;
    const timer = setInterval(() => {
      setLockSeconds((prev) => {
        if (prev <= 1) {
          setError('');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [lockSeconds]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (lockSeconds > 0) {
      setError(`Sistema bloqueado por 3 intentos. Espera ${lockSeconds}s.`);
      return;
    }

    if (!email.trim() || !password.trim() || !captchaInput.trim()) {
      setError('Todos los campos y el CAPTCHA son obligatorios.');
      return;
    }

    try {
      setLoading(true);
      const data = await api.login({
        email: email.trim(),
        password,
        captchaId,
        captchaText: captchaInput.trim(),
      });

      setToken(data.access_token);
      onLoginSuccess(data.user);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al iniciar sesión.';
      setError(msg);

      const match = msg.match(/(\d+)\s*segundos/i);
      if (match) {
        setLockSeconds(Number(match[1]));
      }

      await fetchCaptcha();
    } finally {
      setLoading(false);
    }
  };

  const handleRecoverStep1 = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setSimulatedToken(null);

    if (!email.trim()) {
      setError('Ingresa tu correo electrónico registrado.');
      return;
    }

    try {
      setLoading(true);
      const res = await api.forgotPassword(email.trim());
      setRecoveryStep(2);

      if (res.sentByEmail) {
        setSuccessMsg(res.message);
      } else {
        setSimulatedToken(res.resetToken ?? null);
        setSuccessMsg('Se simuló el envío del correo de recuperación.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo generar el código.');
    } finally {
      setLoading(false);
    }
  };

  const handleRecoverStep2 = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!tokenInput.trim()) {
      setError('Ingresa el código de 6 dígitos.');
      return;
    }
    if (newPassword.length < 6) {
      setError('La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }

    try {
      setLoading(true);
      const res = await api.resetPassword({
        email: email.trim(),
        token: tokenInput.trim(),
        newPassword,
      });

      setSuccessMsg(res.message);
      setRecoveryStep(1);
      setTokenInput('');
      setNewPassword('');
      setSimulatedToken(null);
      setLockSeconds(0);
      setMode('login');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar la contraseña.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 md:p-8 select-none">
      {/* Fondo abstracto azul */}
      <LuxuryBlueBackground />

      {/* Tarjeta Split-Screen */}
      <div className="relative z-10 bg-white/95 backdrop-blur-md w-full max-w-[1000px] rounded-3xl shadow-[0_20px_60px_rgba(15,23,42,0.12)] overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[590px] border border-slate-200/90">
        {/* Lado Izquierdo: Formulario */}
        <div className="md:col-span-6 p-8 md:p-12 flex flex-col justify-between bg-white">
          <div className="flex items-center gap-2.5">
            <BrandGeometricMark />
            <span className="font-extrabold text-sm tracking-tight text-[#0F172A]">
              Librería<span className="text-[#2563EB]">Lider</span>
            </span>
          </div>

          <div className="max-w-xs mx-auto w-full my-6">
            <div className="text-center mb-7">
              <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
                {mode === 'login' ? 'Iniciar Sesión' : 'Recuperar Acceso'}
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                {mode === 'login'
                  ? 'Ingresa tus credenciales para acceder al sistema'
                  : 'Restablece tu contraseña en dos pasos'}
              </p>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            {successMsg && (
              <div className="mb-4 p-3 bg-blue-50 border border-blue-200 text-blue-800 text-xs rounded-lg flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#2563EB]" />
                <span>{successMsg}</span>
              </div>
            )}

            {mode === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Correo Electrónico
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={lockSeconds > 0 || loading}
                    placeholder="admin@libreria.com"
                    className="w-full border-b border-slate-300 pb-2 text-xs text-[#0F172A] font-medium placeholder:text-slate-300 focus:outline-none focus:border-[#2563EB] transition bg-transparent"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-[11px] font-semibold text-slate-400">
                      Contraseña
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('recover');
                        setRecoveryStep(1);
                        setSimulatedToken(null);
                        setError('');
                        setSuccessMsg('');
                      }}
                      className="text-[11px] text-slate-400 hover:text-[#2563EB] transition"
                    >
                      ¿Olvidaste tu clave?
                    </button>
                  </div>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={lockSeconds > 0 || loading}
                    placeholder="••••••••"
                    className="w-full border-b border-slate-300 pb-2 text-xs text-[#0F172A] font-medium placeholder:text-slate-300 focus:outline-none focus:border-[#2563EB] transition bg-transparent"
                  />
                </div>

                {/* CAPTCHA SVG */}
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#2563EB]" /> Verificación CAPTCHA
                    </span>
                    <button
                      type="button"
                      onClick={fetchCaptcha}
                      className="text-slate-400 hover:text-[#0F172A] transition"
                      title="Generar nuevo código"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex gap-2 items-center">
                    <div
                      className="w-2/5 h-10 bg-[#EFF6FF] border border-slate-200 rounded-lg overflow-hidden flex items-center justify-center select-none [&>svg]:w-full [&>svg]:h-full"
                      dangerouslySetInnerHTML={{ __html: captchaSvg }}
                    />
                    <input
                      type="text"
                      value={captchaInput}
                      onChange={(e) => setCaptchaInput(e.target.value)}
                      disabled={lockSeconds > 0 || loading}
                      placeholder="Código"
                      className="w-3/5 h-10 bg-white border border-slate-300 rounded-lg px-3 text-xs text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={lockSeconds > 0 || loading}
                  className={`w-full py-2.5 rounded-xl font-bold text-xs tracking-wide transition flex items-center justify-center gap-2 ${
                    lockSeconds > 0 || loading
                      ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                      : 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-md shadow-blue-600/25'
                  }`}
                >
                  {lockSeconds > 0 ? (
                    <>
                      <Lock className="w-3.5 h-3.5" /> Bloqueado ({lockSeconds}s)
                    </>
                  ) : loading ? (
                    'Verificando...'
                  ) : (
                    'Ingresar'
                  )}
                </button>

                {/* Acceso rápido */}
                <div className="pt-3 border-t border-slate-100">
                  <p className="text-[10px] text-slate-400 text-center uppercase tracking-wider mb-2">
                    Acceso rápido de demostración
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEmail('admin@libreria.com');
                        setPassword('Admin123!');
                      }}
                      className="border border-slate-200 hover:border-[#0F172A] rounded-lg py-1.5 px-2 text-[10px] text-slate-600 transition text-center"
                    >
                      <span className="font-bold text-[#0F172A] block">Administrador</span>
                      admin@libreria.com
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEmail('vendedor@libreria.com');
                        setPassword('Vendedor123!');
                      }}
                      className="border border-slate-200 hover:border-[#2563EB] rounded-lg py-1.5 px-2 text-[10px] text-slate-600 transition text-center"
                    >
                      <span className="font-bold text-[#2563EB] block">Vendedor</span>
                      vendedor@libreria.com
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              <div className="space-y-4">
                {recoveryStep === 1 ? (
                  <form onSubmit={handleRecoverStep1} className="space-y-4">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Correo registrado
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="tu_correo@gmail.com"
                        className="w-full border-b border-slate-300 pb-2 text-xs text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs transition disabled:opacity-60"
                    >
                      {loading ? 'Enviando código...' : 'Enviar Código'}
                    </button>
                  </form>
                ) : (
                  <div className="space-y-4">
                    {simulatedToken && (
                      <div className="rounded-xl border border-blue-200 bg-slate-50 overflow-hidden text-left shadow-xs">
                        <div className="bg-[#0F172A] px-3 py-1.5 flex items-center justify-between text-[10px] text-white font-bold">
                          <span className="flex items-center gap-1.5">
                            <Mail className="w-3 h-3 text-[#38BDF8]" />
                            Vista Previa de Correo
                          </span>
                          <span className="text-[#38BDF8]">Simulación</span>
                        </div>
                        <div className="p-3 space-y-1 text-[11px] text-slate-600">
                          <p>
                            <strong className="text-[#0F172A]">Para:</strong> {email}
                          </p>
                          <p>
                            <strong className="text-[#0F172A]">Asunto:</strong> Código de recuperación
                          </p>
                          <div className="mt-2 bg-white border border-dashed border-[#2563EB] rounded-lg py-2 px-3 flex items-center justify-between">
                            <span className="font-mono text-base font-black tracking-[0.25em] text-[#0F172A]">
                              {simulatedToken}
                            </span>
                            <button
                              type="button"
                              onClick={() => setTokenInput(simulatedToken)}
                              className="text-[10px] font-bold bg-[#EFF6FF] hover:bg-[#2563EB] text-[#2563EB] hover:text-white px-2.5 py-1 rounded-md transition"
                            >
                              Autocompletar
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    <form onSubmit={handleRecoverStep2} className="space-y-4">
                      <input
                        type="text"
                        value={tokenInput}
                        onChange={(e) => setTokenInput(e.target.value)}
                        placeholder="Código de 6 dígitos"
                        className="w-full border-b border-slate-300 pb-2 text-xs font-mono text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                      />
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Nueva contraseña (mín. 6 caracteres)"
                        className="w-full border-b border-slate-300 pb-2 text-xs text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
                      />
                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs transition disabled:opacity-60"
                      >
                        {loading ? 'Actualizando...' : 'Actualizar Contraseña'}
                      </button>
                    </form>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setRecoveryStep(1);
                    setSimulatedToken(null);
                    setError('');
                    setSuccessMsg('');
                  }}
                  className="w-full flex items-center justify-center gap-1.5 text-xs text-slate-400 hover:text-[#0F172A] pt-2 transition"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Volver al inicio de sesión
                </button>
              </div>
            )}
          </div>

          <p className="text-[10px] text-slate-400 text-center">
            Sistema de Gestión de Inventario y Ventas • Librería Lider
          </p>
        </div>

        {/* Lado Derecho: Arte Geométrico Azul + Vista Previa */}
        <div className="hidden md:flex md:col-span-6 bg-[#0F172A] relative flex-col justify-between overflow-hidden">
          <div className="relative h-[68%] w-full overflow-hidden">
            <LoginAbstractArtwork />

            <div className="absolute inset-x-10 bottom-4 bg-white rounded-xl shadow-2xl border border-slate-200 p-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 mb-3">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#2563EB]" />
                  <span className="w-2 h-2 rounded-full bg-[#93C5FD]" />
                  <span className="w-2 h-2 rounded-full bg-[#0F172A]" />
                </div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Panel en Vivo
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between bg-slate-50 px-3 py-2 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Package className="w-3.5 h-3.5 text-[#2563EB]" />
                    <span className="text-[11px] font-bold text-[#0F172A]">
                      Material Escolar y Oficina
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-[#2563EB] bg-[#EFF6FF] px-2 py-0.5 rounded">
                    Activo
                  </span>
                </div>
                <div className="flex items-center justify-between bg-slate-50 px-3 py-2 rounded-lg">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-3.5 h-3.5 text-[#0F172A]" />
                    <span className="text-[11px] font-bold text-[#0F172A]">
                      Control de Caja y Reportes
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-[#2563EB]">100%</span>
                </div>
              </div>
            </div>
          </div>

          <div className="h-[32%] bg-[#0F172A] px-10 py-6 flex flex-col items-center justify-center text-center">
            <h2 className="text-base font-bold text-white tracking-tight">
              Gestiona tu inventario con precisión
            </h2>
            <p className="text-[11px] text-slate-400 mt-2 max-w-xs leading-relaxed">
              Controla ventas diarias, stock de útiles escolares, reportes en PDF y auditoría de accesos desde un solo lugar.
            </p>
            <div className="flex items-center gap-1.5 mt-5">
              <span className="w-5 h-1 rounded-full bg-[#2563EB]" />
              <span className="w-1.5 h-1 rounded-full bg-slate-600" />
              <span className="w-1.5 h-1 rounded-full bg-slate-600" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}