// Primitivos comuns, úteis no código e consistentes na navegação.
export function Page({title,children}) { return <section className="stack"><h1>{title}</h1>{children}</section>; }
export function Panel({children,title}) { return <section className="panel stack">{title&&<h2>{title}</h2>}{children}</section>; }
export function Status({children,error=false}) { return children ? <p className="status" role={error?'alert':'status'}>{children}</p> : null; }
export function Button({primary=false,children,...props}) { return <button type="button" className={primary?'primary':''} {...props}>{children}</button>; }
