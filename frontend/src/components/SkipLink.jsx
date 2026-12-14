// The first thing the Tab key reaches: moves past the menu to the layout's <main id="content">.
export default function SkipLink() {
  return (
    <a
      href="#content"
      onClick={(event) => {
        // Not a real navigation, which would reset pages that depend on the address.
        event.preventDefault();
        document.getElementById("content").focus();
      }}
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[1100] focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:font-semibold focus:text-primary focus:shadow-lg"
    >
      Skip to content
    </a>
  );
}
