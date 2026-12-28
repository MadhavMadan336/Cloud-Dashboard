import json
import os
import sys

data = json.load(sys.stdin)
credentials = data.get("Credentials", data)

if not credentials.get("SessionToken"):
    sys.exit("Temporary AWS credentials required.")

variables = {
    "AWS_ACCESS_KEY_ID": credentials["AccessKeyId"],
    "AWS_SECRET_ACCESS_KEY": credentials["SecretAccessKey"],
    "AWS_SESSION_TOKEN": credentials["SessionToken"]
}

fd = os.open(".env.aws", os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)

with os.fdopen(fd, "w") as file:
    for name, value in variables.items():
        file.write(f"{name}={value}\n")

os.chmod(".env.aws", 0o600)
print("Temporary AWS credentials configured successfully.")
