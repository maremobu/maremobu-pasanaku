export function UnitSelect({ name, defaultValue }: { name: string; defaultValue: string }) {
  return (
    <select name={name} className="input" defaultValue={defaultValue}>
      <option value="MINUTOS">minutos</option>
      <option value="HORAS">horas</option>
      <option value="DIAS">días</option>
      <option value="SEMANAS">semanas</option>
      <option value="MESES">meses</option>
    </select>
  );
}
