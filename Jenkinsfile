pipeline {
    agent any

    options {
        timestamps()
    }

    environment {
        JWT_SECRET = 'ci-validation-only-not-for-deployment'
        MONGO_PASSWORD = 'ci-validation-only-not-for-deployment'
    }

    stages {
        stage('Build Validation') {
            steps {
                sh 'bash scripts/ci-check.sh'
            }
        }

        stage('Validate Docker Compose') {
            steps {
                sh 'docker compose config --quiet'
            }
        }

        stage('Build Docker Images') {
            steps {
                sh 'docker compose build'
            }
        }
    }

    post {
        success {
            echo 'CloudDashboard pipeline completed successfully.'
        }

        failure {
            echo 'CloudDashboard pipeline failed.'
        }
    }
}
