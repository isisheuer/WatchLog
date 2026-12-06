import { Link } from "wouter";
import { ArrowLeft } from "lucide-react";
import { LogoMark, Wordmark } from "@/components/Logo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

const UPDATED_AT = "6 de dezembro de 2026";

type Section = { heading: string; paragraphs: string[]; items?: string[] };

function LegalPage({
  title,
  intro,
  sections,
}: {
  title: string;
  intro: string;
  sections: Section[];
}) {
  return (
    <div className="min-h-dvh bg-background">
      <header className="safe-top border-b border-border">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <LogoMark className="h-7 w-7 text-amber" />
            <Wordmark className="text-lg" />
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="container max-w-3xl pb-20 pt-10">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition hover:text-foreground">
          <ArrowLeft size={13} /> Voltar ao início
        </Link>

        <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.2em] text-amber">
          Documento legal
        </p>
        <h1 className="font-display mt-2 text-balance text-3xl font-medium leading-tight sm:text-4xl">
          {title}
        </h1>
        <p className="mt-2 text-xs text-muted-foreground">Última atualização: {UPDATED_AT}</p>
        <p className="mt-6 text-[15px] leading-relaxed text-muted-foreground">{intro}</p>

        <div className="mt-10 space-y-9">
          {sections.map((section, index) => (
            <section key={section.heading} className="space-y-3">
              <h2 className="font-display text-xl font-medium">
                <span className="mr-2 text-amber">{String(index + 1).padStart(2, "0")}</span>
                {section.heading}
              </h2>
              {section.paragraphs.map(paragraph => (
                <p key={paragraph} className="text-[15px] leading-relaxed text-foreground/85">
                  {paragraph}
                </p>
              ))}
              {section.items && (
                <ul className="space-y-2 pl-5">
                  {section.items.map(item => (
                    <li
                      key={item}
                      className="list-disc text-[15px] leading-relaxed text-foreground/85 marker:text-amber">
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        <footer className="mt-14 border-t border-border pt-6 text-xs text-muted-foreground">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link href="/privacidade" className="transition hover:text-foreground">
              Política de privacidade
            </Link>
            <Link href="/termos" className="transition hover:text-foreground">
              Termos de serviço
            </Link>
            <span className="text-muted-foreground/70">
              Este produto usa a API do TMDB, mas não é endossado ou certificado pelo TMDB.
            </span>
          </div>
        </footer>
      </main>
    </div>
  );
}

export default function Privacy() {
  return (
    <LegalPage
      title="Política de privacidade"
      intro="O WatchLog é um caderno pessoal de cinema. Esta política explica, em linguagem simples, quais dados o site guarda, por que precisa deles e como você pode apagá-los a qualquer momento."
      sections={[
        {
          heading: "Quem trata os seus dados",
          paragraphs: [
            "O WatchLog é um projeto pessoal mantido pelo seu responsável, que hospeda o site e o banco de dados e pode ser contatado pelo endereço de suporte informado na tela de consentimento do Google — o mesmo e-mail usado para entrar no serviço.",
          ],
        },
        {
          heading: "Quais dados são recolhidos",
          paragraphs: [
            "O WatchLog recolhe apenas o necessário para funcionar como um diário de filmes e séries:",
          ],
          items: [
            "Dados da conta Google, quando você escolhe entrar com o Google: nome, endereço de e-mail, identificador da conta e foto de perfil.",
            "Dados que você mesmo registra: títulos na biblioteca, status de cada título, notas, resenhas, registros do diário (data, plataforma, reassistida), progresso de episódios e listas que você criar.",
            "Preferências de uso: tema claro, escuro ou automático, e o nome ou a foto que você escolher exibir no perfil.",
          ],
        },
        {
          heading: "Para que esses dados são usados",
          paragraphs: [
            "Os dados existem para mostrar a sua biblioteca, o seu diário e as suas estatísticas nos seus aparelhos, e para manter a sessão aberta entre visitas. Não são usados para publicidade, perfilamento comercial ou treino de modelos de inteligência artificial.",
          ],
        },
        {
          heading: "Cookies e sessão",
          paragraphs: [
            "O WatchLog usa um único cookie essencial de sessão, que mantém você conectado após o login com o Google. Ele é inacessível a scripts da página, não é usado para rastreamento e desaparece quando você sai da conta. Não há cookies de publicidade nem de redes sociais.",
          ],
        },
        {
          heading: "Serviços de terceiros",
          paragraphs: [
            "O serviço depende de três terceiros, cada um com o seu próprio papel:",
          ],
          items: [
            "Google — autenticação. Recebe apenas o pedido de confirmação de identidade; não recebe o conteúdo da sua biblioteca.",
            "TMDB — catálogo. O WatchLog consulta pôsteres, sinopses, elenco e episódios. Suas pesquisas não são vinculadas à sua identidade nesse serviço.",
            "Manus — infraestrutura de hospedagem e banco de dados gerenciado onde as informações ficam armazenadas.",
          ],
        },
        {
          heading: "Partilha de informação",
          paragraphs: [
            "Seus dados não são vendidos, alugados nem trocados. Uma lista marcada como pública pode ser vista por qualquer pessoa que tenha o link, e a sua escolha é sempre explícita — listas nascem privadas.",
          ],
        },
        {
          heading: "Conservação e eliminação",
          paragraphs: [
            "Os dados permanecem guardados enquanto a conta existir. A opção Excluir conta, no Perfil, apaga de imediato a conta e tudo o que está ligado a ela: biblioteca, diário, episódios, listas e preferências. A operação é definitiva e não pode ser desfeita.",
          ],
        },
        {
          heading: "Segurança",
          paragraphs: [
            "O acesso aos seus dados exige uma sessão válida emitida depois do login com o Google, e cada pedido é verificado no servidor — nenhum outro usuário consegue ler ou alterar a sua estante. O tráfego é sempre cifrado por HTTPS.",
          ],
        },
        {
          heading: "Os seus direitos",
          paragraphs: [
            "Nos termos do Regulamento Geral sobre a Proteção de Dados, você pode pedir acesso, correção, portabilidade ou eliminação dos seus dados, e opor-se ao tratamento. A maior parte disso é feita diretamente no site, no Perfil; para qualquer outro pedido, use o endereço de suporte indicado no início desta página.",
          ],
        },
        {
          heading: "Alterações desta política",
          paragraphs: [
            "Se a política mudar, a data de atualização no topo desta página também muda. Alterações relevantes serão comunicadas dentro do próprio site.",
          ],
        },
      ]}
    />
  );
}

export function Terms() {
  return (
    <LegalPage
      title="Termos de serviço"
      intro="Estes termos descrevem as regras de uso do WatchLog. Ao entrar no site com a sua conta Google, você concorda com eles."
      sections={[
        {
          heading: "O que é o WatchLog",
          paragraphs: [
            "O WatchLog é um serviço gratuito e pessoal para registrar filmes e séries: o que você assistiu, o que quer ver, onde parou numa série, as suas notas, resenhas e listas. O serviço é oferecido como está, sem promessa de disponibilidade permanente.",
          ],
        },
        {
          heading: "A sua conta",
          paragraphs: [
            "O acesso é feito exclusivamente com uma conta Google. Você é responsável por manter essa conta segura e por todas as ações feitas no WatchLog enquanto a sua sessão estiver ativa. É necessário ter idade para consentir no tratamento dos seus dados no seu país.",
          ],
        },
        {
          heading: "Conteúdo do catálogo",
          paragraphs: [
            "Pôsteres, sinopses, elenco e informações de episódios vêm do TMDB. Este produto usa a API do TMDB, mas não é endossado ou certificado pelo TMDB. Os direitos sobre esses materiais pertencem aos seus respetivos titulares e eles são exibidos apenas para identificação dos títulos.",
          ],
        },
        {
          heading: "O seu conteúdo",
          paragraphs: [
            "As notas, resenhas e listas que você escreve continuam a ser suas. Você concede ao WatchLog apenas a permissão técnica necessária para armazená-las e exibi-las de volta para você — e, no caso de listas marcadas como públicas, para quem tiver o link.",
          ],
        },
        {
          heading: "Uso aceitável",
          paragraphs: [
            "Não é permitido usar o serviço para publicar conteúdo ilegal, ofensivo ou que viole direitos de terceiros nas resenhas e listas públicas, nem tentar acessar dados de outras pessoas, sobrecarregar a infraestrutura ou contornar os mecanismos de autenticação.",
          ],
        },
        {
          heading: "Disponibilidade e alterações",
          paragraphs: [
            "O WatchLog pode ser atualizado, suspenso ou encerrado a qualquer momento, e funcionalidades podem mudar sem aviso prévio. Recomendamos manter cópia das resenhas mais longas que você queira preservar.",
          ],
        },
        {
          heading: "Limitação de responsabilidade",
          paragraphs: [
            "O serviço é fornecido sem garantias de adequação a um fim específico. Na medida permitida pela lei aplicável, o responsável pelo WatchLog não responde por perdas indiretas decorrentes do uso ou da indisponibilidade do serviço.",
          ],
        },
        {
          heading: "Encerramento",
          paragraphs: [
            "Você pode encerrar o uso a qualquer momento com a opção Excluir conta, no Perfil, que remove definitivamente os seus dados. O responsável pode encerrar contas que violem estes termos.",
          ],
        },
        {
          heading: "Lei aplicável",
          paragraphs: [
            "Estes termos regem-se pela legislação portuguesa, sem prejuízo das normas de proteção do consumidor e de proteção de dados aplicáveis na União Europeia.",
          ],
        },
      ]}
    />
  );
}
