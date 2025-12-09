import base64

image_path = "test.jpg"   # put your image name here

with open(image_path, "rb") as img_file:
    base64_string = base64.b64encode(img_file.read()).decode("utf-8")

print(base64_string)
