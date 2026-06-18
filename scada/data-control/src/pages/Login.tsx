
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Zap, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import { login } from '@/services/auth/auth.service';

const Login = () => {
  const [reg, setReg] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { saveUser } = useAuth();
  const navigate = useNavigate();

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    setLoading(true);

    if (name.trim() === "" || password.trim() === "" || reg.trim() === "") {
      toast({
        title: "Erro ao fazer login",
        description: "Preencha registro, nome e senha.",
        variant: "destructive",
      });
      setLoading(false);
      return;
    }

    try {
      const data = await login({ reg, username: name, password });

      if (data.success) {
        saveUser(data.user.id, data.user.reg, data.user.username);
        navigate('/');
      } else{
        setError('Login inválido. Verifique os dados informados.');
      }

    } catch (error: any) {
      console.log(error);
      toast({
        title: "Erro ao fazer login",
        description: "Verifique suas credenciais.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <div className="flex justify-center mb-6">
            <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-blue-600">
              <Zap className="h-8 w-8 text-white" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            DataControl
          </h1>
          <p className="text-gray-600">
            Sistema de Controle e Monitoramento de Equipamentos
          </p>
        </div>

        <form onSubmit={handleSignIn} className="space-y-6">
          <div className="space-y-4">

            <div>
              <Label htmlFor="reg" className="text-sm font-medium text-gray-700">
                Registro
              </Label>
              <Input
                id="reg"
                type="text"
                value={reg}
                onChange={(e) => setReg(e.target.value)}
                className="mt-1"
                placeholder="Digite seu registro"
                disabled={loading}
                required
              />
            </div>

            <div>
              <Label htmlFor="name" className="text-sm font-medium text-gray-700">
                Nome
              </Label>
              <Input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1"
                placeholder="Digite seu nome completo"
                disabled={loading}
                required
              />
            </div>

            <div>
              <Label htmlFor="password" className="text-sm font-medium text-gray-700">
                Senha
              </Label>
              <div className="relative mt-1">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-10"
                  placeholder="Digite sua senha"
                  disabled={loading}
                  required
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5 text-gray-400" />
                  ) : (
                    <Eye className="h-5 w-5 text-gray-400" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {error && (
            <div className="text-red-600 text-sm text-center">
              {error}
            </div>
          )}

          <Button type="submit" className="w-full" disabled={loading}>
            { loading ? "Aguarde..." : "Acessar Aplicação"}
          </Button>
        </form>

        <div className="text-center text-xs text-gray-500">
          <p>© 2025 DataControl - Todos os direitos reservados</p>
        </div>
      </div>
    </div>
  );
};

export default Login;
