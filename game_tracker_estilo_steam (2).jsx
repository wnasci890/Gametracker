import { useEffect, useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { Trophy, CheckCircle, Clock, Cloud, Plus, Trash } from "lucide-react";

// ================= FIREBASE =================
import { initializeApp } from "firebase/app";
import { getFirestore, doc, onSnapshot, setDoc } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDtWpgXyNTHersw6FjzVTDxJf7KUc6EcFw",
  authDomain: "gametracker-fff5e.firebaseapp.com",
  projectId: "gametracker-fff5e",
  storageBucket: "gametracker-fff5e.firebasestorage.app",
  messagingSenderId: "669328211350",
  appId: "1:669328211350:web:a705e16f53edf9acddf1b7"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const GLOBAL_DOC = doc(db, "gameTracker", "global");

/* =====================================================
   CONFIG
===================================================== */
const PERFIS = [
  { id: "wnasci", nome: "Wnasci890", avatar: "🎮" },
  { id: "lucks", nome: "LucKs", avatar: "🔥" },
  { id: "evra", nome: "Evrakilll991", avatar: "🏆" }
];

const JOGOS_PADRAO = [
  { nome: "Elden Ring", capa: "https://cdn.cloudflare.steamstatic.com/steam/apps/1245620/header.jpg" },
  { nome: "Dark Souls III", capa: "https://cdn.cloudflare.steamstatic.com/steam/apps/374320/header.jpg" }
];

/* =====================================================
   HOOK: useGameTracker (FIRESTORE)
===================================================== */
function useGameTracker(perfilId) {
  const [state, setState] = useState({ jogos: [], status: {}, horas: {} });
  const [filtro, setFiltro] = useState("Todos");

  useEffect(() => {
    const unsub = onSnapshot(GLOBAL_DOC, snap => {
      if (snap.exists()) {
        setState(snap.data());
      } else {
        setDoc(GLOBAL_DOC, { jogos: JOGOS_PADRAO, status: {}, horas: {} });
      }
    });
    return () => unsub();
  }, []);

  function update(data) {
    setDoc(GLOBAL_DOC, { ...state, ...data });
  }

  function addJogo(nome, capa) {
    if (!nome || !capa) return;
    update({ jogos: [...state.jogos, { nome, capa }] });
  }

  function removerJogo(nome) {
    update({ jogos: state.jogos.filter(j => j.nome !== nome) });
  }

  function marcar(jogo, valor) {
    update({ status: { ...state.status, [`${perfilId}-${jogo}`]: valor } });
  }

  function adicionarHora(jogo) {
    const k = `${perfilId}-${jogo}`;
    update({ horas: { ...state.horas, [k]: (state.horas[k] || 0) + 1 } });
  }

  function getStatus(jogo) {
    return state.status[`${perfilId}-${jogo}`] || "Não jogado";
  }

  function getHoras(jogo) {
    return state.horas[`${perfilId}-${jogo}`] || 0;
  }

  const jogosFiltrados = useMemo(() => {
    return state.jogos.filter(j => {
      const s = getStatus(j.nome);
      if (filtro === "Todos") return true;
      if (filtro === "Platinados") return s === "Platinado";
      if (filtro === "Feitos") return s === "Feito";
      if (filtro === "Não jogados") return s === "Não jogado";
      return true;
    });
  }, [state, filtro]);

  const estatisticas = useMemo(() => {
    return {
      feitos: state.jogos.filter(j => getStatus(j.nome) === "Feito").length,
      platinados: state.jogos.filter(j => getStatus(j.nome) === "Platinado").length,
      horas: state.jogos.reduce((a, j) => a + getHoras(j.nome), 0)
    };
  }, [state]);

  return { ...state, filtro, setFiltro, jogosFiltrados, estatisticas, addJogo, removerJogo, marcar, adicionarHora, getStatus, getHoras };
}

/* =====================================================
   APP
===================================================== */
export default function App() {
  const [perfil, setPerfil] = useState(PERFIS[0]);
  const tracker = useGameTracker(perfil.id);

  return (
    <div className="min-h-screen bg-[#0e141b] text-white p-6">
      <header className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">🎮 Game Tracker</h1>
        <select className="bg-[#1b2838] p-2 rounded-xl text-white" value={perfil.id} onChange={e => setPerfil(PERFIS.find(p => p.id === e.target.value))}>
          {PERFIS.map(p => <option key={p.id} value={p.id}>{p.avatar} {p.nome}</option>)}
        </select>
      </header>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <Stat label="Jogos" value={tracker.jogos.length} />
        <Stat label="Feitos" value={tracker.estatisticas.feitos} />
        <Stat label="Platinados" value={tracker.estatisticas.platinados} />
        <Stat label="Horas" value={tracker.estatisticas.horas} />
      </section>

      <section className="bg-[#1b2838] p-4 rounded-xl mb-6">
        <h3 className="font-bold mb-2">Adicionar jogo</h3>
        <AddGame onAdd={tracker.addJogo} />
      </section>

      <select className="bg-[#1b2838] p-2 rounded-xl mb-6" value={tracker.filtro} onChange={e => tracker.setFiltro(e.target.value)}>
        <option>Todos</option>
        <option>Platinados</option>
        <option>Feitos</option>
        <option>Não jogados</option>
      </select>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {tracker.jogosFiltrados.map(jogo => {
          const s = tracker.getStatus(jogo.nome);
          return (
            <motion.div key={jogo.nome} whileHover={{ scale: 1.05 }}>
              <Card className="bg-[#1b2838] rounded-2xl relative">
                {s === "Platinado" && <Trophy className="absolute top-3 right-3 text-yellow-400" />}
                {s === "Feito" && <CheckCircle className="absolute top-3 right-3 text-green-400" />}
                <img src={jogo.capa} className="rounded-t-2xl" />
                <CardContent className="p-4">
                  <h2 className="text-lg font-semibold">{jogo.nome}</h2>
                  <p>Status: {s}</p>
                  <p className="flex items-center gap-1 mb-3"><Clock size={14} /> {tracker.getHoras(jogo.nome)}h</p>
                  <div className="flex flex-wrap gap-2">
                    <Button onClick={() => tracker.marcar(jogo.nome, "Feito")}>Feito</Button>
                    <Button onClick={() => tracker.marcar(jogo.nome, "Platinado")}>Platinar</Button>
                    <Button variant="secondary" onClick={() => tracker.adicionarHora(jogo.nome)}>+1h</Button>
                    <Button variant="destructive" onClick={() => tracker.removerJogo(jogo.nome)}><Trash size={16} /></Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      <footer className="text-xs mt-10 flex items-center gap-2">
        <Cloud size={14} /> Firebase • Dados compartilhados em tempo real
      </footer>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <Card className="bg-[#1b2838] p-4 text-center">
      <p className="text-sm">{label}</p>
      <p className="text-xl font-bold">{value}</p>
    </Card>
  );
}

function AddGame({ onAdd }) {
  const [nome, setNome] = useState("");
  const [capa, setCapa] = useState("");
  return (
    <div className="flex flex-col sm:flex-row gap-2">
      <input className="p-2 rounded bg-[#0e141b]" placeholder="Nome" value={nome} onChange={e => setNome(e.target.value)} />
      <input className="p-2 rounded bg-[#0e141b]" placeholder="URL da capa" value={capa} onChange={e => setCapa(e.target.value)} />
      <Button onClick={() => { onAdd(nome, capa); setNome(""); setCapa(""); }}><Plus size={16} /></Button>
    </div>
  );
}

// TESTES
(function runtimeTests() {
  console.assert(PERFIS.length === 3, "Perfis incorretos");
})();
