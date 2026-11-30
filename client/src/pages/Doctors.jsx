import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api, { errorMessage } from "../api";
import PasswordInput from "../components/PasswordInput";
const schema = z.object({
  first_name: z.string().min(1, "First name is required"),
  last_name: z.string().min(1, "Last name is required"),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "At least 8 characters"),
});

export default function Doctors() {
  const qc = useQueryClient();
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [search, setSearch] = useState("");
  const { register, handleSubmit, reset, formState: { errors } } = useForm({ resolver: zodResolver(schema) });

  const list = useQuery({
    queryKey: ["doctors-admin", search],
    queryFn: async () => (await api.get("/doctors/", { params: { search: search || undefined } })).data.results,
  });

  const m = useMutation({
    mutationFn: (v) => api.post("/doctors/", v),
    onSuccess: (_, v) => {
      setError("");
      setOk(`Doctor account created for ${v.email}. Share the temporary password with them.`);
      reset();
      qc.invalidateQueries({ queryKey: ["doctors-admin"] });
      qc.invalidateQueries({ queryKey: ["doctors"] });
    },
    onError: (e) => { setOk(""); setError(errorMessage(e)); },
  });

  return (
    <>
      <h2>Doctors</h2>
      <form className="card" onSubmit={handleSubmit((v) => m.mutate(v))}>
        <h3>Add a doctor</h3>
        {error && <p className="err">{error}</p>}
        {ok && <p className="okmsg">{ok}</p>}
        <label>First name<input {...register("first_name")} /></label>
        {errors.first_name && <p className="err">{errors.first_name.message}</p>}
        <label>Last name<input {...register("last_name")} /></label>
        {errors.last_name && <p className="err">{errors.last_name.message}</p>}
        <label>Email<input type="email" autoComplete="off" {...register("email")} /></label>
        {errors.email && <p className="err">{errors.email.message}</p>}
        <label>Temporary password<PasswordInput registration={register("password")} autoComplete="new-password" /></label>
        {errors.password && <p className="err">{errors.password.message}</p>}
        <button disabled={m.isPending}>{m.isPending ? "Saving..." : "Create doctor"}</button>
      </form>

      <div className="card">
        <div className="filters">
          <input placeholder="Search doctors" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {list.isLoading ? <p>Loading...</p> : list.isError ? <p className="err">{errorMessage(list.error)}</p> : (
          <table>
            <thead><tr><th>Name</th><th>Email</th></tr></thead>
            <tbody>
              {list.data.length === 0 && <tr><td colSpan="2">No doctors found.</td></tr>}
              {list.data.map((d) => (
                <tr key={d.id}><td>{`${d.first_name} ${d.last_name}`.trim() || "-"}</td><td>{d.email}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}