import json
import os
import re
from docx import Document

def parse_docx(file_path, category, sub_category):
    if not os.path.exists(file_path):
        print(f"Skipping: {file_path} (File not found)")
        return []

    doc = Document(file_path)
    content = []
    current_item = None

    for para in doc.paragraphs:
        text = para.text.strip()
        if not text: continue

        # Identify a new section (Day X or Roadmap Topic)
        day_match = re.search(r'(?i)Day\s*:?\s*(\d+)', text)
        
        if para.style.name.startswith('Heading') or day_match:
            if current_item: content.append(current_item)
            
            day_val = int(day_match.group(1)) if day_match else None
            current_item = {
                "title": text,
                "category": category,      # "Challenge" or "Roadmap"
                "sub_category": sub_category, # "Phase 1", "RoadMap 1", etc.
                "day": day_val,
                "description": "",
                "code_snippets": []
            }
        elif current_item:
            # Code detection
            if any(k in text for k in ['import ', 'def ', 'plt.', 'pd.', 'np.']):
                current_item["code_snippets"].append(text)
            else:
                current_item["description"] += text + " "

    if current_item: content.append(current_item)
    return content

def main():
    all_data = []
    
    # 1. Process the 4 Phases
    for i in range(1, 5):
        file_name = f"data/Phase{i}.docx"
        all_data.extend(parse_docx(file_name, "Challenge", f"Phase {i}"))

    # 2. Process the 2 Roadmaps
    for i in range(1, 3):
        file_name = f"data/RoadMap{i}.docx"
        all_data.extend(parse_docx(file_name, "Roadmap", f"Part {i}"))

    # Sort Challenge days numerically
    all_data.sort(key=lambda x: (x['category'], x.get('day') if x.get('day') else 0))

    with open('data.json', 'w', encoding='utf-8') as f:
        json.dump(all_data, f, indent=4)
    
    print(f"✅ Processed {len(all_data)} total items from Phases and Roadmaps!")

if __name__ == "__main__":
    main()