import React, { useState } from "react";
import { Card } from "primereact/card";
import { InputText } from "primereact/inputtext";
import { Password } from "primereact/password";
import { Button } from "primereact/button";
import { Toast } from "primereact/toast";
import { useNavigate } from "react-router-dom";
import { Divider } from "primereact/divider";

export default function Login({ setToken }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const toast = React.useRef(null);
  const navigate = useNavigate();

  const handleLogin = async () => {
    try {
      const res = await fetch("https://imp-cobranca-c7o5.vercel.app/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (data.token) {
        localStorage.setItem("token", data.token);
        setToken(data.token);

        navigate("/");
      } else {
        throw new Error();
      }
    } catch {
      toast.current.show({
        severity: "error",
        summary: "Erro",
        detail: "Login inválido",
      });
    }
  };

  return (
    <div className="flex align-items-center justify-content-center min-h-screen">
      <Toast ref={toast} />
      <Card>
        <div className="card">
          <div className="flex align-items-center justify-content-center">
            <div className="w-full md:w-5 flex flex-column align-items-center justify-content-center gap-3 py-5">
              <div className="flex flex-wrap justify-content-center align-items-center gap-2">
                <label className="w-6rem">Email</label>
                <InputText
                  id="username"
                  type="text"
                  className="w-12rem"
                  placeholder="Email"
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="flex flex-wrap justify-content-center align-items-center gap-2">
                <label className="w-6rem">Senha</label>
                <InputText
                  id="password"
                  type="password"
                  className="w-12rem"
                  placeholder="Senha"
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <Button
                label="Login"
                icon="pi pi-user"
                className="w-10rem mx-auto"
                onClick={handleLogin}
              />
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
