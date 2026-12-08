import { ImageInput } from "./image-input";

export function CiFields({ defaults }: { defaults?: { ciNumber?: string | null; ciExtension?: string | null } }) {
  return (
    <fieldset className="space-y-3 rounded-xl border border-slate-200 p-4">
      <legend className="px-1 text-sm font-semibold">Carnet de identidad (CI)</legend>
      <p className="text-xs text-slate-500">
        Algunos grupos exigen CI verificado. Adjunta anverso y reverso; el organizador o MAREMOBU lo revisa.
      </p>
      <div className="grid grid-cols-3 gap-2">
        <div className="col-span-2">
          <label className="label">Número</label>
          <input name="ciNumber" inputMode="numeric" className="input" defaultValue={defaults?.ciNumber ?? ""} placeholder="1234567" />
        </div>
        <div>
          <label className="label">Exp.</label>
          <select name="ciExtension" className="input" defaultValue={defaults?.ciExtension ?? ""}>
            <option value="">—</option>
            {["LP", "SC", "CB", "OR", "PT", "CH", "TJ", "BE", "PD"].map((e) => <option key={e}>{e}</option>)}
          </select>
        </div>
      </div>
      <ImageInput name="ciFront" label="CI anverso" capture="environment" maxSide={1600} />
      <ImageInput name="ciBack" label="CI reverso" capture="environment" maxSide={1600} />
    </fieldset>
  );
}
