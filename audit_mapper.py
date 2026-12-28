import os
import re
import json

# Estensioni da tracciare
EXTENSIONS = ('.html', '.php', '.js', '.css', '.json', '.webp', '.png', '.jpg', '.svg')

def scan_project(root_dir):
    all_files = set()
    referenced_files = set()
    api_calls = set()
    dependencies = {}

    # 1. Indicizza tutti i file del progetto
    for root, dirs, files in os.walk(root_dir):
        # Ignora cartelle di sistema o versionamento
        dirs[:] = [d for d in dirs if d not in ['.git', 'node_modules', '.github']]
        for file in files:
            if file.endswith(EXTENSIONS):
                rel_path = os.path.relpath(os.path.join(root, file), root_dir).replace("\\", "/")
                all_files.add(rel_path)

    # Regex per individuare riferimenti: src="", href="", fetch(""), url(), require/include
    pattern = re.compile(r"""(?:src|href|url|fetch|require|include)\s*[:=\(]\s*['"\`]?([^'"`\)\s>]+)""", re.IGNORECASE)

    # 2. Scansione del codice sorgente
    for file in all_files:
        if file.endswith(('.html', '.php', '.js', '.css')):
            dependencies[file] = []
            try:
                with open(os.path.join(root_dir, file), 'r', encoding='utf-8', errors='ignore') as f:
                    content = f.read()
                    matches = pattern.findall(content)
                    for m in matches:
                        # Pulizia parametri URL o frammenti (#, ?)
                        clean_m = m.split('?')[0].split('#')[0].lstrip('/')
                        
                        # Verifica API / URL esterne
                        if m.startswith('http://') or m.startswith('https://'):
                            api_calls.add(m.split('?')[0])
                        
                        # Riferimenti a file locali
                        for possible_file in all_files:
                            if possible_file.endswith(clean_m) or clean_m.endswith(possible_file):
                                referenced_files.add(possible_file)
                                if possible_file not in dependencies[file]:
                                    dependencies[file].append(possible_file)
            except Exception as e:
                print(f"Errore lettura {file}: {e}")

    # 3. Identifica orfani (eccetto entry-points come index.html, robots.txt, ecc.)
    entry_points = {'index.html', '404.html', 'robots.txt', 'sitemap.xml', 'sitemap-static.xml'}
    orphans = all_files - referenced_files - entry_points

    print("====================================================")
    print(f"🔍 SCANSIONE COMPLETATA: {len(all_files)} file totali trovati.")
    print(f"🔗 File collegati (Attivi): {len(referenced_files)}")
    print(f"⚠️  Possibili file orfani/inutilizzati: {len(orphans)}")
    print("====================================================")
    
    print("\n[!] FILE SOSPETTI ORFANI (Candidati all'eliminazione):")
    for o in sorted(orphans):
        print(f"  - {o}")

    print("\n[+] ENDPOINT API / SERVIZI ESTERNI INDIVIDUATI:")
    for api in sorted(api_calls):
        print(f"  - {api}")

    # Salva il report della mappa in JSON
    report = {
        "summary": {
            "total_files": len(all_files),
            "linked_files": len(referenced_files),
            "orphan_files": len(orphans)
        },
        "orphans": list(orphans),
        "dependencies": dependencies,
        "external_endpoints": list(api_calls)
    }
    with open("project_map.json", "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)
    print("\n✅ Mappa dettagliata esportata in 'project_map.json'")

if __name__ == "__main__":
    scan_project(".")
