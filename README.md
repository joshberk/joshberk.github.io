# Joshua Berkoh's Personal Website

This is the source code for my personal website and blog, built with Jekyll and hosted on GitHub Pages. The site serves as a portfolio for my work as a PhD student in Information Technology, and showcases my skills, research interests, and blog posts on cryptography and cybersecurity.

## Features

*   **Jekyll:** A static site generator that is well-suited for this type of project.
*   **GitHub Pages:** A free and reliable hosting service for static websites.
*   **Custom Theme:** A fully custom professional design built with SCSS — no external Jekyll theme.
*   **SCSS:** CSS variables, light/dark mode theming, and responsive layouts.
*   **JavaScript:** Used to add interactive features like a theme toggle, an illustrative network, a relationship explorer, and interactive reports.

## Getting Started

To get a local copy up and running, follow these simple steps.

### Prerequisites

*   Ruby with RubyGems 3.3.22 or newer
*   Bundler 2.3.27
*   Jekyll

### Installation

1.  Clone the repo
    ```sh
    git clone https://github.com/joshberk/joshberk.github.io.git
    ```
2.  Install dependencies
    ```sh
    gem install bundler:2.3.27
    bundle install
    ```
3.  Run the development server
    ```sh
    bundle exec jekyll serve
    ```

See [docs/MAINTENANCE.md](docs/MAINTENANCE.md) for adding content, updating the research
figures and running the checks.

## Security Headers

The site includes a `_headers` file for hosts that support static response header
configuration, such as Cloudflare Pages or Netlify. GitHub Pages does not enforce
that file directly, so use a CDN/reverse proxy if you need HTTP-level CSP,
`frame-ancestors`, HSTS, or Permissions-Policy enforcement in production.

## Contributing

Contributions are what make the open source community such an amazing place to learn, inspire, and create. Any contributions you make are **greatly appreciated**.

If you have a suggestion that would make this better, please fork the repo and create a pull request. You can also simply open an issue with the tag "enhancement".

Don't forget to give the project a star! Thanks again!

1.  Fork the Project
2.  Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3.  Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4.  Push to the Branch (`git push origin feature/AmazingFeature`)
5.  Open a Pull Request

## License

Distributed under the MIT License. See `LICENSE` for more information.
