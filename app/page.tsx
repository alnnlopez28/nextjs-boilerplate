export default function Home() {
  return (
    <main className="min-h-screen bg-zinc-950 px-5 py-10 text-white">
      <div className="mx-auto max-w-xl">

        <header className="mb-10">
          <h1 className="text-4xl font-bold">
            Hevy <span className="text-blue-500">Goals</span>
          </h1>
          <p className="mt-3 text-zinc-400">
            Tus objetivos. Tu progreso. Tu mejor versión.
          </p>
        </header>

        <section className="mb-8 rounded-2xl bg-zinc-900 p-6">
          <h2 className="mb-3 text-2xl font-bold">
            🎯 Mis propósitos
          </h2>

          <p className="mb-5 text-zinc-400">
            Convierte tus entrenamientos en grandes logros.
          </p>

          <div className="rounded-xl bg-zinc-800 p-4">
            <h3 className="font-semibold">
              💪 Conseguir 15 dominadas
            </h3>

            <p className="mt-2 text-sm text-zinc-400">
              Progreso: 12 de 15 repeticiones
            </p>

            <div className="mt-3 h-3 rounded-full bg-zinc-700">
              <div
                className="h-3 rounded-full bg-blue-500"
                style={{ width: "80%" }}
              />
            </div>

            <p className="mt-3 text-sm text-blue-400">
              ¡Solo te faltan 3 repeticiones!
            </p>
          </div>
        </section>

        <section className="mb-8 rounded-2xl bg-zinc-900 p-6">
          <h2 className="mb-4 text-2xl font-bold">
            ✅ Mis hábitos
          </h2>

          <div className="space-y-4">
            <label className="flex items-center gap-3">
              <input type="checkbox" className="h-5 w-5" />
              🧘 Meditar 10 minutos
            </label>

            <label className="flex items-center gap-3">
              <input type="checkbox" className="h-5 w-5" />
              💧 Beber suficiente agua
            </label>

            <label className="flex items-center gap-3">
              <input type="checkbox" className="h-5 w-5" />
              😴 Dormir 8 horas
            </label>
          </div>
        </section>

        <section className="rounded-2xl bg-zinc-900 p-6">
          <h2 className="mb-3 text-2xl font-bold">
            🏆 Mis logros
          </h2>

          <p className="text-zinc-400">
            ¡Cada pequeño progreso cuenta!
          </p>

          <div className="mt-4 rounded-xl bg-blue-500/10 p-4 text-blue-400">
            🎉 ¡Estás cada vez más cerca de tus objetivos!
          </div>
        </section>

      </div>
    </main>
  );
}
