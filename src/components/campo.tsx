export const classeDeCampo =
  "w-full rounded-lg border border-azul-claro bg-white px-3 py-2.5 aria-invalid:border-red-700";

type Props = Readonly<{
  nome: string;
  rotulo: string;
  erro?: string;
  /** Texto de apoio abaixo do campo, como o contador de caracteres. */
  dica?: React.ReactNode;
  children: (atributos: {
    id: string;
    name: string;
    className: string;
    "aria-invalid": boolean;
    "aria-describedby": string | undefined;
  }) => React.ReactNode;
}>;

/** Rótulo, controle e mensagem de erro ligados entre si para leitores de tela. */
export function Campo({ nome, rotulo, erro, dica, children }: Props) {
  const idDoErro = `${nome}-erro`;
  return (
    <div className="flex flex-col gap-1">
      <label className="font-semibold" htmlFor={nome}>
        {rotulo}
      </label>
      {children({
        id: nome,
        name: nome,
        className: classeDeCampo,
        "aria-invalid": Boolean(erro),
        "aria-describedby": erro ? idDoErro : undefined,
      })}
      {dica && <div className="text-right text-xs text-texto-secundario">{dica}</div>}
      {erro && (
        <p className="text-sm text-red-700" id={idDoErro}>
          {erro}
        </p>
      )}
    </div>
  );
}
