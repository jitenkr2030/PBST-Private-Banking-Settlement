import * as yaml from 'js-yaml';
import * as fs from 'fs';
import { describe, test, expect } from '@jest/globals';

describe('GitHub Actions CI/CD Pipeline', () => {
  let githubWorkflow: any;

  beforeAll(() => {
    const fileContents = fs.readFileSync('.github/workflows/ci-cd.yml', 'utf8');
    githubWorkflow = yaml.load(fileContents);
  });

  test('workflow file is valid YAML', () => {
    expect(githubWorkflow).toBeDefined();
    expect(githubWorkflow.name).toBe('CI/CD Pipeline');
  });

  test('workflow triggers are properly configured', () => {
    expect(githubWorkflow.on).toBeDefined();
    expect(githubWorkflow.on.push).toBeDefined();
    expect(githubWorkflow.on.push.branches).toContain('main');
    expect(githubWorkflow.on.pull_request).toBeDefined();
  });

  test('all required jobs are defined', () => {
    const jobs = githubWorkflow.jobs;
    expect(jobs).toBeDefined();
    expect(jobs['code-quality']).toBeDefined();
    expect(jobs['test']).toBeDefined();
    expect(jobs['build']).toBeDefined();
    expect(jobs['deploy-dev']).toBeDefined();
    expect(jobs['deploy-staging']).toBeDefined();
    expect(jobs['deploy-prod']).toBeDefined();
    expect(jobs['smoke-test']).toBeDefined();
    expect(jobs['notify']).toBeDefined();
  });

  test('code quality job has correct steps', () => {
    const codeQualityJob = githubWorkflow.jobs['code-quality'];
    expect(codeQualityJob.steps).toBeDefined();
    
    const stepNames = codeQualityJob.steps.map((step: any) => step.name);
    expect(stepNames).toContain('Checkout code');
    expect(stepNames).toContain('Setup Node.js');
    expect(stepNames).toContain('Install dependencies');
    expect(stepNames).toContain('Run ESLint');
    expect(stepNames).toContain('Run Prettier');
  });

  test('test job includes unit and integration tests', () => {
    const testJob = githubWorkflow.jobs['test'];
    expect(testJob.steps).toBeDefined();
    
    const stepNames = testJob.steps.map((step: any) => step.name);
    expect(stepNames).toContain('Run unit tests');
    expect(stepNames).toContain('Run integration tests');
    expect(stepNames).toContain('Upload coverage');
  });

  test('build job creates multi-platform Docker images', () => {
    const buildJob = githubWorkflow.jobs['build'];
    expect(buildJob.steps).toBeDefined();
    
    const dockerBuildStep = buildJob.steps.find(
      (step: any) => step.name === 'Build and push Docker images'
    );
    expect(dockerBuildStep).toBeDefined();
    expect(dockerBuildStep.with.platforms).toBeDefined();
  });

  test('deployment jobs have environment configuration', () => {
    const deployDevJob = githubWorkflow.jobs['deploy-dev'];
    expect(deployDevJob.environment).toBe('development');
    
    const deployStagingJob = githubWorkflow.jobs['deploy-staging'];
    expect(deployStagingJob.environment).toBe('staging');
    
    const deployProdJob = githubWorkflow.jobs['deploy-prod'];
    expect(deployProdJob.environment).toBe('production');
  });

  test('deployment jobs have proper dependencies', () => {
    const deployDevJob = githubWorkflow.jobs['deploy-dev'];
    expect(deployDevJob.needs).toContain('build');
    
    const deployStagingJob = githubWorkflow.jobs['deploy-staging'];
    expect(deployStagingJob.needs).toContain('deploy-dev');
    
    const deployProdJob = githubWorkflow.jobs['deploy-prod'];
    expect(deployProdJob.needs).toContain('deploy-staging');
  });

  test('smoke test job runs after each deployment', () => {
    const smokeTestJob = githubWorkflow.jobs['smoke-test'];
    expect(smokeTestJob.needs).toBeDefined();
    expect(smokeTestJob.needs.length).toBeGreaterThan(0);
  });

  test('notification job runs on completion', () => {
    const notifyJob = githubWorkflow.jobs['notify'];
    expect(notifyJob['if']).toBe('always()');
    expect(notifyJob.needs).toBeDefined();
  });

  test('required secrets are used', () => {
    const workflowString = JSON.stringify(githubWorkflow);
    expect(workflowString).toContain('${{ secrets.DOCKER_USERNAME }}');
    expect(workflowString).toContain('${{ secrets.DOCKER_PASSWORD }}');
    expect(workflowString).toContain('${{ secrets.KUBECONFIG_DEV }}');
    expect(workflowString).toContain('${{ secrets.KUBECONFIG_STAGING }}');
    expect(workflowString).toContain('${{ secrets.KUBECONFIG_PROD }}');
  });

  test('caching is configured for dependencies', () => {
    const testJob = githubWorkflow.jobs['test'];
    const cacheStep = testJob.steps.find(
      (step: any) => step.uses && step.uses.startsWith('actions/cache')
    );
    expect(cacheStep).toBeDefined();
  });

  test('artifacts are uploaded', () => {
    const testJob = githubWorkflow.jobs['test'];
    const uploadArtifactStep = testJob.steps.find(
      (step: any) => step.uses && step.uses.startsWith('actions/upload-artifact')
    );
    expect(uploadArtifactStep).toBeDefined();
  });
});

describe('GitLab CI/CD Pipeline', () => {
  let gitlabCI: any;

  beforeAll(() => {
    const fileContents = fs.readFileSync('.gitlab-ci.yml', 'utf8');
    gitlabCI = yaml.load(fileContents);
  });

  test('CI file is valid YAML', () => {
    expect(gitlabCI).toBeDefined();
  });

  test('all stages are defined', () => {
    expect(gitlabCI.stages).toBeDefined();
    expect(gitlabCI.stages).toContain('code-quality');
    expect(gitlabCI.stages).toContain('security-scan');
    expect(gitlabCI.stages).toContain('dependency-scan');
    expect(gitlabCI.stages).toContain('test');
    expect(gitlabCI.stages).toContain('build');
    expect(gitlabCI.stages).toContain('deploy');
    expect(gitlabCI.stages).toContain('performance-test');
  });

  test('code quality job is configured', () => {
    expect(gitlabCI['code-quality']).toBeDefined();
    expect(gitlabCI['code-quality'].stage).toBe('code-quality');
  });

  test('security scanning is configured', () => {
    expect(gitlabCI['trivy-scan']).toBeDefined();
    expect(gitlabCI['trivy-scan'].stage).toBe('security-scan');
  });

  test('dependency scanning is configured', () => {
    expect(gitlabCI['snyk-scan']).toBeDefined();
    expect(gitlabCI['snyk-scan'].stage).toBe('dependency-scan');
  });

  test('test jobs are configured', () => {
    expect(gitlabCI['unit-tests']).toBeDefined();
    expect(gitlabCI['integration-tests']).toBeDefined();
  });

  test('build job uses Docker-in-Docker', () => {
    expect(gitlabCI['build']).toBeDefined();
    expect(gitlabCI['build'].services).toBeDefined();
    expect(gitlabCI['build'].services).toContain('docker:dind');
  });

  test('deployment jobs for all environments are defined', () => {
    expect(gitlabCI['deploy-dev']).toBeDefined();
    expect(gitlabCI['deploy-staging']).toBeDefined();
    expect(gitlabCI['deploy-prod']).toBeDefined();
  });

  test('production deployment requires manual action', () => {
    expect(gitlabCI['deploy-prod']).toBeDefined();
    expect(gitlabCI['deploy-prod'].when).toBe('manual');
  });

  test('performance testing is configured', () => {
    expect(gitlabCI['k6-load-test']).toBeDefined();
    expect(gitlabCI['k6-load-test'].stage).toBe('performance-test');
  });

  test('rollback job is available', () => {
    expect(gitlabCI['rollback-prod']).toBeDefined();
    expect(gitlabCI['rollback-prod'].when).toBe('manual');
  });

  test('artifacts are configured for important jobs', () => {
    expect(gitlabCI['unit-tests'].artifacts).toBeDefined();
    expect(gitlabCI['build'].artifacts).toBeDefined();
  });

  test('cache is configured for dependencies', () => {
    expect(gitlabCI.cache).toBeDefined();
    expect(gitlabCI.cache.paths).toBeDefined();
  });

  test('environment variables are configured', () => {
    expect(gitlabCI.variables).toBeDefined();
    expect(gitlabCI.variables.DOCKER_DRIVER).toBe('overlay2');
  });

  test('only rules are properly configured', () => {
    expect(gitlabCI['deploy-dev'].only).toBeDefined();
    expect(gitlabCI['deploy-staging'].only).toBeDefined();
    expect(gitlabCI['deploy-prod'].only).toBeDefined();
  });

  test('security scan allows failures for warnings', () => {
    expect(gitlabCI['trivy-scan'].allow_failure).toBeDefined();
  });
});

describe('Pipeline Security Configuration', () => {
  test('GitHub Actions - Secrets are not hardcoded', () => {
    const fileContents = fs.readFileSync('.github/workflows/ci-cd.yml', 'utf8');
    
    // Check for common patterns of hardcoded secrets
    expect(fileContents).not.toMatch(/password\s*:\s*['"][^$]/i);
    expect(fileContents).not.toMatch(/token\s*:\s*['"][^$]/i);
    expect(fileContents).not.toMatch(/api[_-]?key\s*:\s*['"][^$]/i);
  });

  test('GitLab CI - Secrets are not hardcoded', () => {
    const fileContents = fs.readFileSync('.gitlab-ci.yml', 'utf8');
    
    // Check for common patterns of hardcoded secrets
    expect(fileContents).not.toMatch(/password\s*:\s*['"][^$]/i);
    expect(fileContents).not.toMatch(/token\s*:\s*['"][^$]/i);
    expect(fileContents).not.toMatch(/api[_-]?key\s*:\s*['"][^$]/i);
  });
});

describe('Pipeline Performance Optimization', () => {
  test('GitHub Actions - Caching is used', () => {
    const fileContents = fs.readFileSync('.github/workflows/ci-cd.yml', 'utf8');
    const workflow = yaml.load(fileContents) as any;
    
    let hasCaching = false;
    Object.values(workflow.jobs).forEach((job: any) => {
      if (job.steps) {
        job.steps.forEach((step: any) => {
          if (step.uses && step.uses.includes('actions/cache')) {
            hasCaching = true;
          }
        });
      }
    });
    
    expect(hasCaching).toBe(true);
  });

  test('GitLab CI - Caching is configured', () => {
    const fileContents = fs.readFileSync('.gitlab-ci.yml', 'utf8');
    const ci = yaml.load(fileContents) as any;
    
    expect(ci.cache).toBeDefined();
    expect(ci.cache.paths).toBeDefined();
    expect(ci.cache.paths.length).toBeGreaterThan(0);
  });

  test('GitHub Actions - Parallel job execution', () => {
    const fileContents = fs.readFileSync('.github/workflows/ci-cd.yml', 'utf8');
    const workflow = yaml.load(fileContents) as any;
    
    // Test and code-quality jobs should run in parallel (no dependency)
    expect(workflow.jobs.test.needs).toBeUndefined();
    expect(workflow.jobs['code-quality'].needs).toBeUndefined();
  });
});

describe('Pipeline Compliance and Quality Gates', () => {
  test('GitHub Actions - Test coverage is checked', () => {
    const fileContents = fs.readFileSync('.github/workflows/ci-cd.yml', 'utf8');
    expect(fileContents).toContain('coverage');
  });

  test('GitLab CI - Security scanning is mandatory', () => {
    const fileContents = fs.readFileSync('.gitlab-ci.yml', 'utf8');
    const ci = yaml.load(fileContents) as any;
    
    expect(ci['trivy-scan']).toBeDefined();
    expect(ci['snyk-scan']).toBeDefined();
  });

  test('Production deployment requires approval', () => {
    const fileContents = fs.readFileSync('.gitlab-ci.yml', 'utf8');
    const ci = yaml.load(fileContents) as any;
    
    expect(ci['deploy-prod'].when).toBe('manual');
  });
});
