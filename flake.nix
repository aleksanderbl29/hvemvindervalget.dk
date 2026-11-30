{
  description = "Website and R/Stan development environment for hvemvindervalget.dk";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";

  outputs = { self, nixpkgs }:
    let
      systems = [ "x86_64-linux" "aarch64-linux" "aarch64-darwin" ];
      forAllSystems = nixpkgs.lib.genAttrs systems;
    in {
      devShells = forAllSystems (system:
        let
          pkgs = import nixpkgs { inherit system; };
          rLock = builtins.fromJSON (builtins.readFile ./pipeline/renv.lock);
          rVersion = rLock.R.Version;
          renvVersion = rLock.Packages.renv.Version;
          projectR = (pkgs.R.override {
            withRecommendedPackages = true;
            enableJava = false;
          }).overrideAttrs (_: {
            version = rVersion;
            src = pkgs.fetchurl {
              url = "https://cran.r-project.org/src/base/R-4/R-${rVersion}.tar.gz";
              hash = "sha256-DXH/cQbsac18Z+HpXtGjzuNViAkx8ut4xTABSp43nyA=";
            };
          });
          rPackages = pkgs.rPackages.override { R = projectR; };
          renv = rPackages.renv.overrideAttrs (_: {
            name = "r-renv-${renvVersion}";
            version = renvVersion;
            src = pkgs.fetchurl {
              url = "https://cran.r-project.org/src/contrib/Archive/renv/renv_${renvVersion}.tar.gz";
              hash = "sha256-D3SBZDV/XztjnEZfaN6KpbTcMX76yQv0lpkjDMWFlgA=";
            };
          });
          r = pkgs.rWrapper.override {
            R = projectR;
            recommendedPackages = [];
            packages = [ renv ];
          };
          rAbseil = pkgs.abseil-cpp_202505.override { cxxStandard = "17"; };
          nativeLibraries = with pkgs; [
            curl openssl libxml2 libsodium libpq libgit2
            gdal geos proj udunits
            fontconfig freetype harfbuzz fribidi
            libpng libjpeg libtiff libwebp zlib bzip2 xz
            icu glpk sqlite rAbseil nodejs-slim_22.libv8
          ];
        in {
          default = pkgs.mkShell {
            packages = with pkgs; [
              nodejs_24 pnpm_10
              r cmdstan
              gnumake gfortran cmake pkg-config git curl which
              pandoc pngquant
            ] ++ lib.optionals stdenv.hostPlatform.isLinux [ wl-clipboard xclip ];
            buildInputs = nativeLibraries;
            LD_LIBRARY_PATH = pkgs.lib.makeLibraryPath (nativeLibraries ++
              pkgs.lib.optionals pkgs.stdenv.hostPlatform.isLinux [ pkgs.stdenv.cc.cc.lib ]);
            CMDSTAN = "${pkgs.cmdstan}/opt/cmdstan";
            PRECOMPILED_HEADERS = "false";
            RENV_CONFIG_PAK_ENABLED = "FALSE";
            RENV_CONFIG_AUTO_SNAPSHOT = "FALSE";
            RENV_CONFIG_CACHE_SYMLINKS = "FALSE";
            UDUNITS2_XML_PATH = "${pkgs.udunits}/share/udunits/udunits2.xml";
            shellHook = ''
              export RENV_PATHS_ROOT="$(git rev-parse --show-toplevel)/pipeline/renv/local"
              export PKG_CONFIG_PATH="${pkgs.lib.getDev rAbseil}/lib/pkgconfig:$PKG_CONFIG_PATH"
              export V8_PKG_CFLAGS="$(pkg-config --cflags v8)"
              export V8_PKG_LIBS="$(pkg-config --libs v8)"
            '';
          };
        });
    };
}
